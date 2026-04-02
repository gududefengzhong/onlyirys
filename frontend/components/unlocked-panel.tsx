'use client';

import { useState } from "react";
import { ConversationList } from "./conversation-list";
import { ChatWindow } from "./chat-window";

export function UnlockedPanel() {
  const [selectedConversation, setSelectedConversation] = useState<{
    conversationId: string;
    otherUser: `0x${string}`;
  } | null>(null);

  const handleSelectConversation = (conversationId: string, otherUser: `0x${string}`) => {
    setSelectedConversation({ conversationId, otherUser });
  };

  const handleBackToList = () => {
    setSelectedConversation(null);
  };

  if (selectedConversation) {
    return (
      <ChatWindow
        conversationId={selectedConversation.conversationId}
        otherUser={selectedConversation.otherUser}
        onBack={handleBackToList}
      />
    );
  }

  return (
    <ConversationList onSelectConversation={handleSelectConversation} />
  );
}
