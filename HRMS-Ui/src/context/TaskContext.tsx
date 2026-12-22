"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { TaskItem, TaskPriority, TaskCategory } from "@/types/task.types";
import { taskService } from "@/services/task.service";

interface TaskContextType {
  tasks: TaskItem[];
  activeCount: number;
  completedCount: number;
  isLoading: boolean;
  error: string | null;
  page: number;
  pageSize: number;
  totalPages: number;
  goToPage: (page: number) => Promise<void>;
  setPageSize: (pageSize: number) => void;
  toggleTask: (id: string) => Promise<void>;
  addTask: (title: string, priority: TaskPriority, category: TaskCategory) => Promise<boolean>;
  deleteTask: (id: string) => Promise<void>;
  refreshTasks: (search?: string) => Promise<void>;
}

const TaskContext = createContext<TaskContextType>({
  tasks: [],
  activeCount: 0,
  completedCount: 0,
  isLoading: true,
  error: null,
  page: 1,
  pageSize: 50,
  totalPages: 1,
  goToPage: async () => {},
  setPageSize: () => {},
  toggleTask: async () => {},
  addTask: async () => false,
  deleteTask: async () => {},
  refreshTasks: async () => {},
});

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unable to load tasks.";
}

function mapTask(task: TaskItem): TaskItem {
  const id = task._id || task.id;
  if (!id) {
    throw new Error("The server returned a task without an ID.");
  }
  return { ...task, id };
}

export function TaskProvider({ children }: { children: React.ReactNode }) {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCount, setActiveCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const loadTasksFromBackend = useCallback(async (
    search = "",
    requestedPage = 1,
    requestedPageSize = 50,
  ) => {
    setIsLoading(true);
    setError(null);
    setSearchTerm(search);
    try {
      const metricsPromise = search || requestedPage !== 1
        ? Promise.resolve(null)
        : taskService.getMetrics().catch((metricsError) => {
            setError(getErrorMessage(metricsError));
            return null;
          });
      const res = await taskService.getTasks(requestedPage, search, requestedPageSize);
      const metrics = await metricsPromise;
      const taskData = Array.isArray(res?.data) ? res.data : [];
      setTasks(taskData.map(mapTask));
      setPage(requestedPage);
      setPageSize(requestedPageSize);
      const total = res.pagination?.total ?? taskData.length;
      const reportedTotalPages = res.pagination?.pages ??
        (typeof res.pagination?.total === "number"
          ? Math.ceil(total / requestedPageSize)
          : taskData.length === requestedPageSize
            ? requestedPage + 1
            : requestedPage);
      setTotalPages(
        Math.max(1, reportedTotalPages),
      );
      if (metrics?.data) {
        setActiveCount(metrics.data.active);
        setCompletedCount(metrics.data.completed);
      } else if (!search && requestedPage === 1) {
        const completed = taskData.filter((task) => task.isCompleted).length;
        setCompletedCount(completed);
        setActiveCount(taskData.length - completed);
      }
    } catch (loadError) {
      setTasks([]);
      setTotalPages(1);
      setError(getErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadTasksFromBackend("", 1, 50));
  }, [loadTasksFromBackend]);

  const goToPage = useCallback(
    async (requestedPage: number) => {
      const validPage = Math.max(1, Math.min(totalPages, Math.floor(requestedPage)));
      if (validPage !== page || error) {
        await loadTasksFromBackend(searchTerm, validPage, pageSize);
      }
    },
    [error, loadTasksFromBackend, page, pageSize, searchTerm, totalPages],
  );

  const changePageSize = useCallback(
    (nextPageSize: number) => {
      const validPageSize = Math.max(1, Math.min(100, Math.floor(nextPageSize)));
      if (validPageSize !== pageSize) {
        void loadTasksFromBackend(searchTerm, 1, validPageSize);
      }
    },
    [loadTasksFromBackend, pageSize, searchTerm],
  );

  const refreshTasks = useCallback(
    (search = "") => loadTasksFromBackend(search, 1, pageSize),
    [loadTasksFromBackend, pageSize],
  );

  const toggleTask = async (id: string) => {
    setError(null);
    try {
      const res = await taskService.toggleTask(id);
      if (res?.data) {
        const updatedTask = mapTask(res.data);
        const currentTask = tasks.find((task) => task.id === id);
        if (currentTask && currentTask.isCompleted !== updatedTask.isCompleted) {
          setCompletedCount((count) => count + (updatedTask.isCompleted ? 1 : -1));
          setActiveCount((count) => count + (updatedTask.isCompleted ? -1 : 1));
        }
        setTasks((current) => current.map((task) => task.id === id ? updatedTask : task));
      }
    } catch (taskError) {
      setError(getErrorMessage(taskError));
    }
  };

  const addTask = async (
    title: string,
    priority: TaskPriority,
    category: TaskCategory
  ) => {
    setError(null);
    try {
      const res = await taskService.createTask({ title: title.trim(), priority, category });
      if (!res?.data) {
        throw new Error("The server did not return the created task.");
      }
      const newTask = mapTask(res.data);
      setTasks((current) => [newTask, ...current]);
      setActiveCount((count) => count + 1);
      return true;
    } catch (taskError) {
      setError(getErrorMessage(taskError));
      return false;
    }
  };

  const deleteTask = async (id: string) => {
    setError(null);
    try {
      await taskService.deleteTask(id);
      const deletedTask = tasks.find((task) => task.id === id);
      setTasks((current) => current.filter((task) => task.id !== id));
      if (deletedTask) {
        if (deletedTask.isCompleted) {
          setCompletedCount((count) => Math.max(0, count - 1));
        } else {
          setActiveCount((count) => Math.max(0, count - 1));
        }
      }
      await loadTasksFromBackend(searchTerm, 1, pageSize);
    } catch (taskError) {
      setError(getErrorMessage(taskError));
    }
  };

  return (
    <TaskContext.Provider
      value={{
        tasks,
        activeCount,
        completedCount,
        isLoading,
        error,
        page,
        pageSize,
        totalPages,
        goToPage,
        setPageSize: changePageSize,
        toggleTask,
        addTask,
        deleteTask,
        refreshTasks,
      }}
    >
      {children}
    </TaskContext.Provider>
  );
}

export function useTasks() {
  return useContext(TaskContext);
}
