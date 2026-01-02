import { useEffect, useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'
import WorkerPool from './utils/Pool';
import type Task from './structures/BruteforceWorkerTask';
import poll, { finish } from './utils/Polling';




function App() {
  const [count, setCount] = useState(0);

  const freeWorkers = navigator.hardwareConcurrency;
  let usableWorkers = Math.floor(freeWorkers * 0.8);
  let started = false;

  WorkerPool.configure({
    chars: {
      numbers: true,
      letters: true,
      caps: false,
      specials: false
    },
    workerCount: usableWorkers
  });

  const completeTask = (plaintext: string, task: Task): void => {
    finish(plaintext, task.id);
  }

  const prepareTask = (task: Task) => {
    task.onSuccess = completeTask;
  }

  useEffect(() => {
    if(started) return;
    started = true
    setInterval(() => {
      const freeWorkerCount = WorkerPool.freeWorkers.size;
      if(!freeWorkerCount) return;
      poll(
        freeWorkerCount, 
        (tasks) => {
          tasks?.forEach(prepareTask);

          if(!tasks) return;

          for(let i = 0; i < freeWorkerCount; i++){
            const startOffset = i;
            const stepSize = freeWorkerCount;
            WorkerPool.addTask({
              tasks: tasks,
              startOffset: startOffset,
              stepSize: stepSize
            })
          }
        }
      );
    }, 10_000);
  }, [])
  

  return (
    <>
      <div>
        <a href="https://vite.dev" target="_blank">
          <img src={viteLogo} className="logo" alt="Vite logo" />
        </a>
        <a href="https://react.dev" target="_blank">
          <img src={reactLogo} className="logo react" alt="React logo" />
        </a>
      </div>
      <h1>Vite + React</h1>
      <div className="card">
        <button onClick={() => setCount((count) => count + 1)}>
          count is {count}
        </button>
        <p>
          Edit <code>src/App.tsx</code> and save to test HMR
        </p>
      </div>
      <p className="read-the-docs">
        Click on the Vite and React logos to learn more
      </p>
    </>
  )
}

export default App
