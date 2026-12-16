
import './reset.css';
import './App.css';

import { BrowserRouter, Routes, Route } from "react-router-dom";
import { MainLayout } from "./components/MainLayout/MainLayout";
import { HomePage } from "./pages/HomePage/HomePage";
import { ScreeningPage } from "./pages/ScreeningPage/ScreeningPage";
import { ResultsPage } from "./pages/ResultsPage/ResultsPage";
import { NotFoundPage } from "./pages/NotFoundPage/NotFoundPage";
import { ScrollToAnchor } from "./helper/ScrollToAnchor/ScrollToAnchor";
import { AuthPage } from './pages/AuthPage/AuthPage';
import { AccountPage } from './pages/AccountPage/AccountPage';

import { ScreeningProvider } from "./context/ScreeningContext";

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
                        <Route element={<ScreeningProvider />}>
                            <Route path="/screening" element={<ScreeningPage />} />
                            <Route path="/results" element={<ResultsPage />} />
                        </Route>
                        <Route path="*" element={<NotFoundPage />} />
                    </Route>
                </Routes>
        </BrowserRouter>
    );
}

export default App;
