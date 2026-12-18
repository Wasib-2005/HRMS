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
  toggleTask: (id: string) => Promise<void>;
  addTask: (title: string, priority: TaskPriority, category: TaskCategory) => Promise<boolean>;
  deleteTask: (id: string) => Promise<void>;
  refreshTasks: () => Promise<void>;
}

const TaskContext = createContext<TaskContextType>({
  tasks: [],
  activeCount: 0,
  completedCount: 0,
  isLoading: true,
  error: null,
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
  const [error, setError] = useState<string | null>(null);

  const loadTasksFromBackend = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await taskService.getTasks();
      const taskData = Array.isArray(res?.data) ? res.data : [];
      setTasks(taskData.map(mapTask));
    } catch (loadError) {
      setTasks([]);
      setError(getErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTasksFromBackend();
  }, [loadTasksFromBackend]);

  const toggleTask = async (id: string) => {
    setError(null);
    try {
      const res = await taskService.toggleTask(id);
      if (res?.data) {
        const updatedTask = mapTask(res.data);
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
      setTasks((current) => current.filter((task) => task.id !== id));
    } catch (taskError) {
      setError(getErrorMessage(taskError));
    }
  };

  const activeCount = tasks.filter((task) => !task.isCompleted).length;
  const completedCount = tasks.length - activeCount;

  return (
    <TaskContext.Provider
      value={{
        tasks,
        activeCount,
        completedCount,
        isLoading,
        error,
        toggleTask,
        addTask,
        deleteTask,
        refreshTasks: loadTasksFromBackend,
      }}
    >
      {children}
    </TaskContext.Provider>
  );
}

export function useTasks() {
  return useContext(TaskContext);
}
