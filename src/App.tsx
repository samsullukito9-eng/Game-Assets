import { ErrorBoundary } from './components/ErrorBoundary';
import { MapApp } from './components/MapApp';

export function App() {
  return (
    <ErrorBoundary>
      <MapApp />
    </ErrorBoundary>
  );
}

export default App;
