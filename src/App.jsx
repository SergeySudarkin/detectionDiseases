import './reset.css'
import './App.css'
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { MainLayout } from "./components/MainLayout/MainLayout";
import { HomePage } from "./pages/HomePage/HomePage";
import { ScreeningPage } from "./pages/ScreeningPage/ScreeningPage";
import { NotFoundPage } from "./pages/NotFoundPage/NotFoundPage";
import { ScrollToAnchor } from "./helper/ScrollToAnchor/ScrollToAnchor";
import { AuthPage } from './pages/AuthPage/AuthPage';
import { AccountPage } from './pages/AccountPage/AccountPage';

function App() {
    return (
        <BrowserRouter>
            <ScrollToAnchor />
            <Routes>
                <Route element={<MainLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/login" element={<AuthPage />} />
                    <Route path="/register" element={<AuthPage />} />
                    <Route path="/account" element={<AccountPage />} />
                    <Route path="/screening" element={<ScreeningPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
