"use client";
import styles from './page.module.css';
import { useState, useEffect, useRef } from 'react';

export default function Home() {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const chatHistoryRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (chatHistoryRef.current) {
      chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
    }
  }, [chatHistory]);

  // Add message to chat history
  const addToHistory = (role, content, isStreaming = false) => {
    if (isStreaming) {
      setChatHistory(prev => {
        const newHistory = [...prev];
        const lastMessage = newHistory[newHistory.length - 1];
        if (lastMessage && lastMessage.role === 'assistant' && lastMessage.isStreaming) {
          // Update existing streaming message
          lastMessage.content = content;
          return newHistory;
        } else {
          // Add new streaming message
          return [...prev, { role, content, timestamp: new Date(), isStreaming }];
        }
      });
    } else {
      // For non-streaming messages, always add new
      setChatHistory(prev => [...prev, { role, content, timestamp: new Date() }]);
    }
  };

  const handleChat = async () => {
    if (!message.trim()) return;
    
    // Add user message to history
    addToHistory('user', message);
    const userMessage = message;
    setMessage('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: userMessage }),
      });
      const data = await res.json();
      
      // Add AI response to history
      addToHistory('assistant', data.response);
      setLoading(false);
    } catch (error) {
      addToHistory('assistant', 'Error: ' + error.message);
      setLoading(false);
    }
  };

  const handleStream = async () => {
    if (!message.trim()) return;
    
    // Add user message to history
    addToHistory('user', message);
    const userMessage = message;
    setMessage('');
    setLoading(true);
    
    // Add initial streaming message
    addToHistory('assistant', '', true);

    try {
      const res = await fetch('/api/steam', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messages: [{ text: userMessage }] }),
      });
      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      let running = true;
      let fullResponse = '';
      
      while (running) {
        const { done, value } = await reader.read();
        if (done) {
          running = false;
          break;
        }
        const chunk = decoder.decode(value);
        chunk.split('\n').forEach((line) => {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              fullResponse += data;
              // Update streaming message in history
              addToHistory('assistant', fullResponse, true);
            } catch (e) {
              console.error('Error parsing stream data:', e);
            }
          }
        });
      }
      
      // Finalize the streaming message by removing isStreaming flag
      setChatHistory(prev => {
        const newHistory = [...prev];
        const lastMessage = newHistory[newHistory.length - 1];
        if (lastMessage && lastMessage.role === 'assistant' && lastMessage.isStreaming) {
          lastMessage.isStreaming = false;
          lastMessage.content = fullResponse;
        }
        return newHistory;
      });
    } catch (error) {
      // Remove the streaming message and add error message
      setChatHistory(prev => {
        const newHistory = prev.filter(msg => !(msg.role === 'assistant' && msg.isStreaming));
        return [...newHistory, { role: 'assistant', content: 'Error: ' + error.message, timestamp: new Date() }];
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.main}>
      <div className={styles.chatContainer}>
        {/* This area will display the chat history and response */}
        <div className={styles.responseArea} ref={chatHistoryRef}>
          {chatHistory.length > 0 ? (
            <div className={styles.chatHistory}>
              {/* Show messages in normal order - oldest first, latest last (OpenAI style) */}
              {chatHistory.map((msg, index) => (
                <div key={index} className={`${styles.message} ${styles[msg.role]}`}>
                  <div className={styles.messageHeader}>
                    <span className={styles.roleIndicator}>
                      {msg.role === 'user' ? '👤 You' : '🤖 AI Assistant'}
                    </span>
                    <span className={styles.timestamp}>
                      {msg.timestamp.toLocaleTimeString()}
                    </span>
                  </div>
                  <div className={styles.messageContent}>
                    {msg.content || (msg.isStreaming ? 'Thinking...' : '')}
                  </div>
                </div>
              ))}
              {loading && (
                <div className={`${styles.message} ${styles.assistant}`}>
                  <div className={styles.messageHeader}>
                    <span className={styles.roleIndicator}>🤖 AI Assistant</span>
                    <span className={styles.timestamp}>Typing...</span>
                  </div>
                  <div className={styles.messageContent}>
                    <div className={styles.typingIndicator}>
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className={styles.welcomeMessage}>
              <h1>NEXT AI</h1>
              <p>Ask me anything! I&apos;m here to help.</p>
            </div>
          )}
        </div>

        {/* The main chat input form */}
        <div className={styles.inputForm}>
          <div className={styles.chatInputWrapper}>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Message NEXT AI…"
              rows="1"
              className={styles.chatTextarea}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (!loading && message.trim()) {
                    handleChat();
                  }
                }
              }}
            />
            <div className={styles.buttonGroup}>
              <button
                onClick={handleChat}
                disabled={loading || !message.trim()}
                className={`${styles.sendButton} ${styles.chatButton}`}
              >
                {loading ? (
                  <div className={styles.spinner}></div>
                ) : (
                  <>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className={styles.sendIcon}
                    >
                      <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                    </svg>
                    <span>Chat</span>
                  </>
                )}
              </button>
              <button 
                onClick={handleStream}
                disabled={loading || !message.trim()}
                className={`${styles.sendButton} ${styles.streamButton}`}
              >
                {loading ? (
                  <div className={styles.spinner}></div>
                ) : (
                  <>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className={styles.sendIcon}
                    >
                      <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                    </svg>
                    <span>Stream</span>
                  </>
                )}
              </button>
            </div>
          </div>
          <p className={styles.footerText}>
            NEXT AI can make mistakes. Consider checking important information.
          </p>
        </div>
      </div>
    </main>
  );
}