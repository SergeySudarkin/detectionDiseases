import './reset.css'
import './App.css'
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { MainLayout } from "./components/MainLayout/MainLayout";
import { HomePage } from "./pages/HomePage/HomePage";
import { Quest } from "./pages/Quest/Quest";
import { NotFoundPage } from "./pages/NotFoundPage/NotFoundPage";
import { ScrollToAnchor } from "./helper/ScrollToAnchor/ScrollToAnchor";

function App() {
    return (
        <BrowserRouter>
            <ScrollToAnchor />
            <Routes>
                <Route element={<MainLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/quest" element={<Quest />} />
                    <Route path="*" element={<NotFoundPage />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
