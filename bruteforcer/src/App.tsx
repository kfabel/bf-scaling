import { useEffect, useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'
import WorkerPool from './utils/Pool';
import poll, { getPairs } from './utils/Polling';
import type { BruteForceOpts } from './utils/PlaintextGenerating';
import type Task from './structures/BruteforceWorkerTask';
import { storeHashes, type HashPair } from './utils/Caching';




function App() {
  const [count, setCount] = useState(0);
  const [activeTasks, setActiveTasks] = useState<string[]>([]);

  useEffect(() => {
    const freeWorkers = navigator.hardwareConcurrency;
    const usableWorkers = Math.floor(freeWorkers * 0.8);

    getPairs().then((pairs: HashPair[]) => {
      console.log(pairs);
      storeHashes(pairs)
    });



    // Configure pool once on mount
    WorkerPool.configure({
      chars: {
        numbers: true,
        letters: true,
        caps: false,
        specials: false
      },
      workerCount: usableWorkers
    });

    // Set up cleanup on unmount and before page unload
    const handleBeforeUnload = () => {
      WorkerPool.terminate();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    WorkerPool.setSuccessHandler((_: BruteForceOpts) => {
        // temporarily moved to plaintext generation
    });

    // Start polling interval
    const intervalId = setInterval(() => {
      const freeWorkerCount = WorkerPool.freeWorkers.size;
      if(!freeWorkerCount) return;
      poll(
        freeWorkerCount * 3, 
        (tasks) => {
          if(!tasks) return;

          setActiveTasks([...activeTasks, ...tasks.map((task: Task) => task.id)]);
          console.log(tasks, activeTasks);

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

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      WorkerPool.terminate();
    };
  }, []);
  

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
        <h2>Active Tasks</h2>
        <ul>
          {activeTasks.map(
            (id: string) => <li key={id}>{id}</li>
          )}
        </ul>
      </div>
      <p className="read-the-docs">
        Click on the Vite and React logos to learn more
      </p>
    </>
  )
}

export default App
