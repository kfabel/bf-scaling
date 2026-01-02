import { bruteforce } from '../utils/PlaintextGenerating';
import type Task from '../structures/BruteforceWorkerTask';

self.onmessage = (e: MessageEvent) => {

  const tasks: Task[] = e.data.tasks;
  const startOffset: number = e.data.startOffset;
  const stepSize: number = e.data.stepSize;
  
  bruteforce({
    tasks: tasks,
    startOffset: startOffset,
    stepSize: stepSize
  });
};