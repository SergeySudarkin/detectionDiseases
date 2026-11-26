import './reset.css'
import './App.css'
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { MainLayout } from "./components/MainLayout/MainLayout";
import { HomePage } from "./pages/HomePage/HomePage";
import { QuestPage } from "./pages/QuestPage/QuestPage";
import { NotFoundPage } from "./pages/NotFoundPage/NotFoundPage";
import { ScrollToAnchor } from "./helper/ScrollToAnchor/ScrollToAnchor";

function App() {
    return (
        <BrowserRouter>
            <ScrollToAnchor />
            <Routes>
                <Route element={<MainLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/quest" element={<QuestPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
