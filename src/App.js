import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import AddMember from "./pages/AddMember";
import Admin from "./pages/Admin";
import Adminpanel from "./pages/Adminpanel";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/add" element={<AddMember />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/adminpanel" element={<Adminpanel />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;