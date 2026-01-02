import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'
import { getCharTable} from './utils/PlaintextGenerating';
import WorkerPool from './utils/Pool';


function App() {
  const [count, setCount] = useState(0);

  const freeWorkers = navigator.hardwareConcurrency;
  let usableWorkers = Math.floor(freeWorkers * 0.8);

  const table = getCharTable({
    numbers: true,
    letters: true,
    caps: false,
    specials: false
  });

  console.log("free:", freeWorkers, "usable:", usableWorkers);

  // bruteforce({
  //   table: table,
  //   minLength: 0,
  //   maxLength: 8,
  //   correctHash: "81620f5ccec6b6ab1364cd17f91a74b2100944487c12b9eb48b1e2307154199a",
  //   doneCallback: (plaintext: string) => {console.log(plaintext)}
  // })

  WorkerPool.configure({
    chars: {
       numbers: true,
      letters: true,
      caps: false,
      specials: false
    },
    workerCount: usableWorkers
  });

  WorkerPool.addTask({
    id: `bf_${Math.random().toString(16)}`,
    data: {
      table: table,
      minLength: 0,
      maxLength: 8,
      correctHash: "81620f5ccec6b6ab1364cd17f91a74b2100944487c12b9eb48b1e2307154199a",
    },
    onSuccess: (plaintext: string) => {console.log(plaintext)}
  })

  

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
