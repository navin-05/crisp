import React, { useEffect } from 'react';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor } from './store';
import { AppRouter } from './components/AppRouter';
import { Toaster } from '@/components/ui/sonner';

function App() {
  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <AppRouter />
        <Toaster />
      </PersistGate>
    </Provider>
  );
}

export default App;