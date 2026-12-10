import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import { ThemeProvider } from './contexts/ThemeContext'
import { DataProvider } from './contexts/DataContext'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <DataProvider>
          <App />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#1a1a19',
                color: '#f0efec',
                border: '1px solid #2c2c2a',
              },
              success: {
                iconTheme: {
                  primary: '#0ca30c',
                  secondary: '#1a1a19',
                },
              },
              error: {
                iconTheme: {
                  primary: '#d03b3b',
                  secondary: '#1a1a19',
                },
              },
            }}
          />
        </DataProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
)


