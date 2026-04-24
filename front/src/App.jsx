import Title from "./components/Title"
import Add from "./pages/Add"
import All from "./pages/All";
import Navigation from "./components/Navigation";

import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";

function App() {

  return (
    <>
      <Toaster
        position="top-right"
        reverseOrder={false}
      />
      <BrowserRouter>
        <div className='App'>
          <Title />
          <Navigation />
          <Routes>
            <Route path="/" element={<Add />} />
            <Route path="/all" element={<All />} />
          </Routes>
        </div>
      </BrowserRouter>
    </>
  )
}

export default App
