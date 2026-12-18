import { Task } from './task.model.js';
import type { TaskCategory, TaskPriority } from './task.interface.js';

export const taskService = {
  async getEmployeeTasks(employeeEmail: string) {
    return Task.find({ employeeEmail }).sort({ order: 1, createdAt: -1 });
  },

  async createTask(data: {
    title: string;
    category?: TaskCategory;
    priority?: TaskPriority;
    dueDateLabel?: string;
    employeeEmail: string;
    userId?: string;
  }) {
    const category = data.category || 'today';
    const count = await Task.countDocuments({ employeeEmail: data.employeeEmail });
    const newTask = new Task({
      title: data.title,
      category,
      priority: data.priority || 'Normal',
      dueDateLabel: data.dueDateLabel || category.charAt(0).toUpperCase() + category.slice(1),
      employeeEmail: data.employeeEmail,
      userId: data.userId,
      order: count + 1,
      isCompleted: false,
    });
    return newTask.save();
  },

  async toggleTask(taskId: string, employeeEmail: string) {
    const task = await Task.findOne({ _id: taskId, employeeEmail });
    if (!task) {
      throw new Error('Task not found.');
    }

    task.isCompleted = !task.isCompleted;
    task.completedAt = task.isCompleted ? new Date() : undefined;
    return task.save();
  },

  async deleteTask(taskId: string, employeeEmail: string) {
    return Task.findOneAndDelete({ _id: taskId, employeeEmail });
  },

  async getMetrics(employeeEmail: string) {
    const all = await Task.find({ employeeEmail });
    const completed = all.filter((task) => task.isCompleted).length;
    return {
      total: all.length,
      active: all.length - completed,
      completed,
      percentage: all.length > 0 ? Math.round((completed / all.length) * 100) : 0,
    };
  },
};

export default taskService;
