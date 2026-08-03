import { Routes, Route } from 'react-router-dom'
import NavBar from './components/NavBar.jsx'
import Overview from './pages/Overview.jsx'
import MineMapPage from './pages/MineMapPage.jsx'
import AlertsPage from './pages/AlertsPage.jsx'
import DevicesPage from './pages/DevicesPage.jsx'
import CameraViewPage from './pages/CameraViewPage.jsx'
import DataLogsPage from './pages/DataLogsPage.jsx'
import useWebSocket from './hooks/useWebSocket.jsx'

export default function App() {
    const { subscribeToDevice, subscribeToStream } = useWebSocket()

    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                minHeight: '100vh',
                background: '#F8FAFC'
            }}
        >
            <NavBar />

            <main
                style={{
                    flex: 1,
                    padding: '32px',
                    maxWidth: '1800px',
                    width: '100%',
                    margin: '0 auto'
                }}
            >
                <Routes>
                    <Route
                        path="/"
                        element={<Overview subscribeToDevice={subscribeToDevice} />}
                    />

                    <Route
                        path="/map"
                        element={<MineMapPage subscribeToDevice={subscribeToDevice} />}
                    />

                    <Route
                        path="/alerts"
                        element={<AlertsPage />}
                    />

                    <Route
                        path="/devices"
                        element={<DevicesPage subscribeToDevice={subscribeToDevice} />}
                    />

                    <Route
                        path="/cameras"
                        element={<CameraViewPage />}
                    />

                    <Route
                        path="/logs"
                        element={<DataLogsPage subscribeToStream={subscribeToStream} />}
                    />
                </Routes>
            </main>
        </div>
    )
}