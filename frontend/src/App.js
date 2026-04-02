// © 2025 Subhasish Nayak. All rights reserved.
// Unauthorized copying, modification, or distribution of this file is strictly prohibited.
import { useState } from 'react';
import { PipelineToolbar } from './toolbar';
import { PipelineUI } from './ui';
import { SubmitButton } from './submit';
import Pattern from './Pattern';
import LandingPage from './LandingPage';

function App() {
  const [hasStarted, setHasStarted] = useState(false);

  if (!hasStarted) {
    return (
      <div>
        <Pattern />
        <LandingPage onStart={() => setHasStarted(true)} />
      </div>
    );
  }

  return (
    <div>
      <Pattern />
      <PipelineToolbar />
      <PipelineUI />
      <SubmitButton />
    </div>
  );
}


export default App;
