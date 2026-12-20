import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bot,
  Download,
  MessageCircle,
  Minimize2,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { aiService } from '../../services/ai/aiService';
import { tripService } from '../../services/trips/tripService';

const SUGGESTED_PROMPTS = [
  'Plan my winter trip.',
  'Suggest the best winter destinations.',
  'What should I pack for my winter trip?',
  'Help me manage my travel budget.',
  'Check weather suitability.',
  'Suggest alternative activities.',
];

function extractTripIdFromPath(pathname) {
  const match = pathname.match(/\/trips\/([^/]+)/);
  if (match && match[1] !== 'new' && match[1] !== 'create') {
    return match[1];
  }
  return null;
}

export function WinterTripChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [activeTripContext, setActiveTripContext] = useState(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi! I am your MUSAFIR Assistant. Tell me which destination you want to visit, your dates, and your budget — I will plan your itinerary, check weather suitability, and build a packing checklist.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      actions: [],
    },
  ]);

  const messagesEndRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const activeTripId = extractTripIdFromPath(location.pathname);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, isOpen, isMinimized]);

  const sendMessage = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      let tripContext = null;
      if (activeTripId) {
        try {
          const trip = await tripService.getTrip(activeTripId);
          if (trip) {
            tripContext = {
              trip_id: trip.trip_id,
              destination: trip.destination_name,
              start_date: trip.start_date,
              end_date: trip.end_date,
              travellers: trip.travellers,
              total_budget: trip.total_budget,
              currency: trip.currency || 'INR',
            };
          }
        } catch {
          // ignore local context fetch failure
        }
      }
      setActiveTripContext(tripContext);
      const res = await aiService.chat({
        message: trimmed,
        conversation_id: conversationId,
        trip_id: activeTripId,
        trip_context: tripContext,
      });
      if (res.conversation_id) {
        setConversationId(res.conversation_id);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          actions: res.suggested_actions || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          text: err?.message || 'AI Assistant is temporarily unavailable. Please try again.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          actions: [],
          isError: true,
          retryText: trimmed,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = async () => {
    if (conversationId) {
      try {
        await aiService.clearChat(conversationId);
      } catch {
        // ignore clear error
      }
    }
    setConversationId(null);
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        text: 'Conversation cleared. How can I help with your winter trip?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        actions: [],
      },
    ]);
  };

  const handleDownloadPdf = async () => {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      let tripContext = activeTripContext;
      if (activeTripId && !tripContext) {
        try {
          const trip = await tripService.getTrip(activeTripId);
          if (trip) {
            tripContext = {
              trip_id: trip.trip_id,
              destination: trip.destination_name,
              start_date: trip.start_date,
              end_date: trip.end_date,
              travellers: trip.travellers,
              total_budget: trip.total_budget,
              currency: trip.currency || 'INR',
            };
          }
        } catch {
          // ignore context lookup error
        }
      }
      const { downloadTripPlanPdf } = await import('../../utils/tripPdfExport');
      const fileName = await downloadTripPlanPdf({ messages, tripContext });
      setMessages((prev) => [
        ...prev,
        {
          id: `pdf_${Date.now()}`,
          role: 'assistant',
          text: `Saved your 7-page illustrated tour brochure as "${fileName}". Send it straight to your group on WhatsApp or email!`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          actions: [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `pdferr_${Date.now()}`,
          role: 'assistant',
          text: 'Could not generate the PDF right now. Please try again.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          actions: [],
          isError: true,
        },
      ]);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleActionClick = (action) => {
    const tripPrefix = activeTripId ? `/trips/${activeTripId}` : '';
    switch (action.action_type) {
      case 'download_trip_pdf':
        handleDownloadPdf();
        break;
      case 'generate_itinerary':
      case 'save_to_my_trips':
        navigate('/trips/create');
        break;
      case 'view_packing_checklist':
        navigate(tripPrefix ? `${tripPrefix}/packing` : '/trips');
        break;
      case 'review_revised_itinerary':
        navigate(tripPrefix ? `${tripPrefix}/itinerary` : '/trips');
        break;
      case 'analyze_budget':
        navigate(tripPrefix ? `${tripPrefix}/budget` : '/trips');
        break;
      case 'simulate_weather':
        navigate('/simulations');
        break;
      default:
        break;
    }
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
          setIsMinimized(false);
        }}
        aria-label="Open MUSAFIR Assistant"
        style={{
          position: 'fixed',
          bottom: '22px',
          right: '22px',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          borderRadius: '9999px',
          background: 'linear-gradient(135deg, #0284c7, #2563eb)',
          color: '#ffffff',
          padding: '12px 18px',
          border: '1px solid rgba(255,255,255,0.2)',
          boxShadow: '0 10px 25px rgba(2, 132, 199, 0.45)',
          cursor: 'pointer',
          fontSize: '14px',
          fontWeight: 600,
        }}
      >
        <MessageCircle size={20} />
        <span>MUSAFIR</span>
      </button>
    );
  }

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        zIndex: 9999,
        width: 'min(400px, calc(100vw - 24px))',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        borderRadius: '16px',
        border: '1px solid rgba(148, 163, 184, 0.25)',
        background: 'rgba(15, 23, 42, 0.96)',
        color: '#f1f5f9',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6)',
        backdropFilter: 'blur(14px)',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          borderBottom: '1px solid rgba(148, 163, 184, 0.15)',
          background: 'rgba(2, 6, 23, 0.75)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: 'rgba(56, 189, 248, 0.18)',
              color: '#38bdf8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Sparkles size={18} />
          </div>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff' }}>
              MUSAFIR Assistant
            </div>
            <div style={{ fontSize: '11px', color: '#94a3b8' }}>
              Your Intelligent Winter Travel Companion
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            title="Download trip plan as PDF"
            aria-label="Download trip plan as PDF"
            style={{
              background: 'rgba(56, 189, 248, 0.14)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              color: '#7dd3fc',
              padding: '5px 8px',
              borderRadius: '8px',
              cursor: downloadingPdf ? 'wait' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '11px',
              fontWeight: 600,
              marginRight: '2px',
            }}
          >
            <Download size={13} />
            <span>{downloadingPdf ? '...' : 'PDF'}</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            title="Clear conversation"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              padding: '6px',
              borderRadius: '8px',
              cursor: 'pointer',
            }}
          >
            <Trash2 size={16} />
          </button>
          <button
            type="button"
            onClick={() => setIsMinimized((v) => !v)}
            title={isMinimized ? 'Expand' : 'Minimize'}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              padding: '6px',
              borderRadius: '8px',
              cursor: 'pointer',
            }}
          >
            <Minimize2 size={16} />
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            title="Close"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              padding: '6px',
              borderRadius: '8px',
              cursor: 'pointer',
            }}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Messages */}
          <div
            style={{
              maxHeight: '360px',
              minHeight: '260px',
              overflowY: 'auto',
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-end',
                    gap: '8px',
                    flexDirection: isUser ? 'row-reverse' : 'row',
                  }}
                >
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: isUser ? '#0284c7' : '#1e293b',
                      color: isUser ? '#ffffff' : '#38bdf8',
                    }}
                  >
                    {isUser ? <User size={15} /> : <Bot size={15} />}
                  </div>
                  <div
                    style={{
                      maxWidth: '78%',
                      borderRadius: '14px',
                      padding: '10px 13px',
                      fontSize: '13px',
                      lineHeight: 1.45,
                      background: isUser ? '#0284c7' : '#1e293b',
                      color: isUser ? '#ffffff' : '#f1f5f9',
                    }}
                  >
                    <div style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</div>
                    {msg.isError && msg.retryText && (
                      <button
                        type="button"
                        onClick={() => sendMessage(msg.retryText)}
                        style={{
                          marginTop: '8px',
                          borderRadius: '8px',
                          border: '1px solid rgba(248, 113, 113, 0.45)',
                          background: 'rgba(239, 68, 68, 0.15)',
                          color: '#fca5a5',
                          padding: '4px 10px',
                          fontSize: '11px',
                          fontWeight: 500,
                          cursor: 'pointer',
                        }}
                      >
                        Retry
                      </button>
                    )}
                    {msg.actions && msg.actions.length > 0 && (
                      <div style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {msg.actions.map((act, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleActionClick(act)}
                            style={{
                              borderRadius: '8px',
                              border: '1px solid rgba(56, 189, 248, 0.4)',
                              background: 'rgba(56, 189, 248, 0.15)',
                              color: '#7dd3fc',
                              padding: '4px 10px',
                              fontSize: '11px',
                              fontWeight: 500,
                              cursor: 'pointer',
                            }}
                          >
                            {act.label}
                          </button>
                        ))}
                      </div>
                    )}
                    <div style={{ marginTop: '4px', fontSize: '10px', opacity: 0.6 }}>
                      {msg.timestamp}
                    </div>
                  </div>
                </div>
              );
            })}

            {loading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#94a3b8' }}>
                <Bot size={15} style={{ color: '#38bdf8' }} />
                <span>MUSAFIR is thinking...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Prompts */}
          {messages.length <= 2 && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px',
                padding: '10px 12px',
                borderTop: '1px solid rgba(148, 163, 184, 0.15)',
              }}
            >
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  style={{
                    borderRadius: '9999px',
                    border: '1px solid rgba(148, 163, 184, 0.25)',
                    background: 'rgba(30, 41, 59, 0.8)',
                    color: '#cbd5e1',
                    padding: '4px 10px',
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Shareable PDF Banner */}
          {messages.some((m) => m.role === 'assistant' && m.id !== 'welcome' && !m.isError) && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                padding: '8px 12px',
                borderTop: '1px solid rgba(148, 163, 184, 0.15)',
                background: 'rgba(2, 132, 199, 0.12)',
              }}
            >
              <span style={{ fontSize: '11px', color: '#bae6fd' }}>
                Share this plan with your group
              </span>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  borderRadius: '8px',
                  border: '1px solid rgba(56, 189, 248, 0.45)',
                  background: 'linear-gradient(135deg, #0284c7, #2563eb)',
                  color: '#ffffff',
                  padding: '5px 10px',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: downloadingPdf ? 'wait' : 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <Download size={13} />
                <span>{downloadingPdf ? 'Generating...' : 'Download PDF'}</span>
              </button>
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 12px',
              borderTop: '1px solid rgba(148, 163, 184, 0.15)',
              background: 'rgba(2, 6, 23, 0.6)',
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about itineraries, weather, packing..."
              style={{
                flex: 1,
                borderRadius: '10px',
                border: '1px solid rgba(148, 163, 184, 0.25)',
                background: 'rgba(30, 41, 59, 0.85)',
                color: '#ffffff',
                padding: '8px 12px',
                fontSize: '13px',
                outline: 'none',
              }}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                border: 'none',
                background: '#0284c7',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
                opacity: loading || !input.trim() ? 0.5 : 1,
              }}
            >
              <Send size={16} />
            </button>
          </form>
        </>
      )}
    </div>
  );
}
