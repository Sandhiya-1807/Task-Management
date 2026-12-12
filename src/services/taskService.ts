
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  Unsubscribe,
} from 'firebase/firestore';

import { db } from '../firebase/config';
import { Task, TaskFormData, TaskPriority, TaskStatus } from '../types';

const TASKS_COLLECTION = 'tasks';

export function subscribeToUserTasks(
  userId: string,
  onTasksUpdate: (tasks: Task[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  if (!userId) {
    onTasksUpdate([]);
    return () => {};
  }

  const tasksQuery = query(
    collection(db, TASKS_COLLECTION),
    where('userId', '==', userId)
  );

  return onSnapshot(
    tasksQuery,
    (snapshot) => {
      const tasks: Task[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();

        return {
          id: docSnap.id,
          userId: data.userId,
          title: data.title || '',
          description: data.description || '',
          priority: (data.priority as TaskPriority) || 'Medium',
          status: (data.status as TaskStatus) || 'To Do',
          dueDate: data.dueDate || '',
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt || new Date().toISOString(),
        };
      });

      onTasksUpdate(tasks);
    },
    (err) => {
      console.error('Firestore onSnapshot error:', err);
      onError(err);
    }
  );
}

export async function createTask(
  userId: string,
  formData: TaskFormData
): Promise<string> {
  if (!userId) {
    throw new Error('User must be authenticated to create a task.');
  }

  const now = new Date().toISOString();

  const taskPayload = {
    userId,
    title: formData.title.trim(),
    description: formData.description ? formData.description.trim() : '',
    priority: formData.priority,
    status: formData.status,
    dueDate: formData.dueDate,
    createdAt: now,
    updatedAt: now,
  };

  const docRef = await addDoc(
    collection(db, TASKS_COLLECTION),
    taskPayload
  );

  return docRef.id;
}

export async function updateTask(
  taskId: string,
  currentTask: Task,
  formData: TaskFormData
): Promise<void> {
  const taskRef = doc(db, TASKS_COLLECTION, taskId);
  const now = new Date().toISOString();

  await updateDoc(taskRef, {
    userId: currentTask.userId,
    title: formData.title.trim(),
    description: formData.description ? formData.description.trim() : '',
    priority: formData.priority,
    status: formData.status,
    dueDate: formData.dueDate,
    createdAt: currentTask.createdAt,
    updatedAt: now,
  });
}

export async function updateTaskStatus(
  currentTask: Task,
  newStatus: TaskStatus
): Promise<void> {
  const taskRef = doc(db, TASKS_COLLECTION, currentTask.id);
  const now = new Date().toISOString();

  await updateDoc(taskRef, {
    userId: currentTask.userId,
    title: currentTask.title,
    description: currentTask.description || '',
    priority: currentTask.priority,
    status: newStatus,
    dueDate: currentTask.dueDate,
    createdAt: currentTask.createdAt,
    updatedAt: now,
  });
}

export async function deleteTask(
  taskId: string,
  userId?: string
): Promise<void> {
  const taskRef = doc(db, TASKS_COLLECTION, taskId);
  await deleteDoc(taskRef);
}
