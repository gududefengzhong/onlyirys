'use client';

import { UnlockedPanel } from '../../../components/unlocked-panel';

export default function ChatPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center justify-center gap-3">
            <span className="text-5xl">💬</span>
            Chat Center
          </h1>
          <p className="text-white/70 text-lg text-center">
            Start conversations with your matches. All messages are stored on Irys, permanently traceable
          </p>
        </div>
        
        <div className="h-[600px]">
          <UnlockedPanel />
        </div>
      </div>
    </div>
  );
}
