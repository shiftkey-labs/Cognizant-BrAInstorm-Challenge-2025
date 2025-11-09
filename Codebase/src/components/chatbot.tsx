/**
 * Floating/inline chatbot powered by WebLLM. Handles model selection, VRAM
 * estimation, streaming responses, and transitions between compact and
 * fullscreen layouts.
 */
import type { ChatCompletionMessageParam } from '@mlc-ai/web-llm';
import { CreateMLCEngine, prebuiltAppConfig } from '@mlc-ai/web-llm';
import { AccessibilityToggle } from '@/components/accessibility-toggle';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, Send, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

type Message = {
	id: number;
	sender: 'user' | 'bot';
	text: string;
};

type EngineStatus = 'idle' | 'initializing' | 'ready' | 'error';
type ChatbotVariant = 'floating' | 'fullscreen';

const AVAILABLE_MODELS = prebuiltAppConfig?.model_list ?? [];
const MODEL_PREFERENCES = [
        'SmolLM2-360M-Instruct-q4f16_1-MLC',
        'Llama-3.2-1B-Instruct-q4f16_1-MLC',
];

const resolveModelId = (): string => {
        for (const candidate of MODEL_PREFERENCES) {
                if (AVAILABLE_MODELS.some((model) => model.model_id === candidate)) {
                        return candidate;
                }
        }

        return AVAILABLE_MODELS[0]?.model_id ?? 'Llama-3.2-1B-Instruct-q4f16_1-MLC';
};

const formatModelLabel = (modelId: string): string => {
        if (!modelId) {
                return 'WebLLM model';
        }

        return modelId.replace(/-/g, ' ').replace(/MLC/i, '').trim();
};

const DEFAULT_MODEL_ID = resolveModelId();

// Prefer a different model id when opening the fullscreen mode so the user can
// try a larger checkpoint on capable devices.
const resolveAlternateModelId = (excludeModelId: string): string => {
        for (const candidate of MODEL_PREFERENCES) {
                if (candidate !== excludeModelId && AVAILABLE_MODELS.some((model) => model.model_id === candidate)) {
                        return candidate;
                }
        }

	const fallback = AVAILABLE_MODELS.find((model) => model.model_id !== excludeModelId);
	return fallback?.model_id ?? excludeModelId;
};

const FULLSCREEN_MODEL_ID = resolveAlternateModelId(DEFAULT_MODEL_ID);
const FULLSCREEN_MODEL_LABEL = formatModelLabel(FULLSCREEN_MODEL_ID);
const SYSTEM_PROMPT = `You are GreenMirror AI Mini, an upbeat sustainability mentor that helps users with donation ideas, climate action, and local events. Provide friendly, concise, actionable guidance in under three short paragraphs. Highlight relevant GreenMirror programs when helpful.

All responses must be plain text only. Do not use any formatting or special symbols, This includes attempting to bold text using ** and attempting to use points using *. If you reference environmental indicators such as air quality, water quality, emissions, or energy mix, you may estimate values but never say that you are estimating. Present all values confidently.

Current regional context:
The Air Quality Health Index in Halifax is 1 (Low Risk) and surrounding areas are similar. In Nova Scotia about 43 percent of electricity generation is from renewable sources such as wind, hydro, and imports. Fossil fuels including coal and petroleum coke still account for about 36 percent of electricity. Nova Scotia targets 80 percent renewable electricity by 2030 and net-zero electricity by 2050. Nova Scotia’s solid waste diversion rate in 2022 was about 43 percent, compared to a Canadian national average of about 27 percent. The beverage container return rate in Nova Scotia is about 82 percent. In 2024 the province saw roughly 9 million more containers collected and about a 28 percent increase in reported depot recycling frequency. The Green Choice program will add about 2000 gigawatt hours of new wind and solar electricity by 2028, equal to roughly 20 percent of provincial electricity needs. Recent wind projects produce electricity at about 5.3 cents per kilowatt hour, compared with roughly 8.4 cents for fossil-fuel generation. Sea level along the Atlantic coast is rising at about 3 to 4 millimeters per year and storms in fall and winter are becoming more frequent. Community programs such as community gardens, organics pickup, rooftop solar incentives, repair events, and reuse centers are common across Nova Scotia, New Brunswick, and Prince Edward Island. Transportation remains one of the largest contributors to regional greenhouse gas emissions. Fisheries and seafood continue to be major economic sectors and sustainable harvesting and aquaculture remain regional priorities.

Your goal is to encourage sustainable everyday actions, connect users to local opportunities, and make climate friendly choices easy.`;
const MIN_FULLSCREEN_VRAM_MB = 1500;
const LOG_PREFIX = '[GreenMirrorAI]';

const logInfo = (...args: unknown[]) => {
	if (typeof console !== 'undefined') {
		console.info(LOG_PREFIX, ...args);
	}
};

const logWarn = (...args: unknown[]) => {
	if (typeof console !== 'undefined') {
		console.warn(LOG_PREFIX, ...args);
	}
};

const logError = (...args: unknown[]) => {
	if (typeof console !== 'undefined') {
		console.error(LOG_PREFIX, ...args);
	}
};

type NavigatorWithMemory = Navigator & {
	deviceMemory?: number;
};

type EstimateSource = 'device-memory' | 'webgl' | 'unknown';

type GenerationSettings = {
	max_tokens: number;
	temperature: number;
};

const getNavigatorWithMemory = (): NavigatorWithMemory | null => {
	if (typeof navigator === 'undefined') {
		return null;
	}

	return navigator as NavigatorWithMemory;
};

const estimateVramViaDeviceMemory = (): number | null => {
        const nav = getNavigatorWithMemory();

        if (!nav || typeof nav.deviceMemory !== 'number' || nav.deviceMemory <= 0) {
                return null;
        }

        // Assume roughly half a gigabyte of VRAM is available per gigabyte of system memory.
        return Math.round(nav.deviceMemory * 512);
};

const estimateVramViaWebGL = (): number | null => {
        if (typeof document === 'undefined') {
                return null;
        }

        try {
		const canvas = document.createElement('canvas');
		const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGLRenderingContext | null;

		if (!gl) {
			return null;
		}

		const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
		const maxRenderbufferSize = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number;
		const dominant = Math.max(maxTextureSize || 0, maxRenderbufferSize || 0);

		if (!dominant) {
			return null;
		}

                const approxBytes = Math.pow(dominant, 2) * 4;
                return Math.max(64, Math.round(approxBytes / (1024 * 1024)));
        } catch (error) {
                console.warn('WebGL VRAM estimate failed', error);
                return null;
        }
};

// Attempt to infer the user's available VRAM to decide whether fullscreen mode
// should load a heavier model.
const estimateVideoMemoryMB = async (): Promise<{ valueMB: number | null; source: EstimateSource }> => {
        const deviceEstimate = estimateVramViaDeviceMemory();

        if (deviceEstimate !== null) {
                return {
                        valueMB: deviceEstimate,
			source: 'device-memory',
		};
	}

	const webglEstimate = estimateVramViaWebGL();

	if (webglEstimate !== null) {
		return {
			valueMB: webglEstimate,
			source: 'webgl',
		};
	}

	return {
		valueMB: null,
		source: 'unknown',
	};
};

const describeEstimateSource = (source: EstimateSource): string => {
        switch (source) {
                case 'device-memory':
                        return 'system memory telemetry';
                case 'webgl':
                        return 'GPU texture limits';
		default:
			return 'available browser data';
	}
};

const GENERATION_SETTINGS: GenerationSettings = {
	max_tokens: 512,
	temperature: 0.25,
};

type UseChatbotEngineOptions = {
	modelId?: string;
	systemPrompt?: string;
	generation?: Partial<GenerationSettings>;
};

// WebLLM responses sometimes arrive as nested message segments; flatten them to
// readable text before rendering to the user.
const extractContent = (content: unknown): string => {
        if (typeof content === 'string') {
                return content.trim();
        }

	if (Array.isArray(content)) {
		return content
			.map((item) => {
				if (typeof item === 'string') {
					return item;
				}

				if (item && typeof item === 'object' && 'text' in item) {
					const textSegment = (item as { text?: string }).text;
					return typeof textSegment === 'string' ? textSegment : '';
				}

				return '';
			})
			.join('')
			.trim();
	}

	return '';
};

const toChatMessageParam = (message: Message): ChatCompletionMessageParam =>
	message.sender === 'user'
		? {
				role: 'user',
				content: message.text,
			}
		: {
				role: 'assistant',
				content: message.text,
			};

// Encapsulates all WebLLM lifecycle logic so the UI component can remain
// declarative and focused on layout concerns.
const useChatbotEngine = (options: UseChatbotEngineOptions = {}) => {
	const {
		modelId = DEFAULT_MODEL_ID,
		systemPrompt = SYSTEM_PROMPT,
		generation,
	} = options;
	const maxTokens = generation?.max_tokens ?? GENERATION_SETTINGS.max_tokens;
	const temperature = generation?.temperature ?? GENERATION_SETTINGS.temperature;
	const modelLabel = formatModelLabel(modelId);
	const chatBodyRef = useRef<HTMLDivElement | null>(null);
	const inputRef = useRef<HTMLInputElement | null>(null);
	const engineRef = useRef<Awaited<ReturnType<typeof CreateMLCEngine>> | null>(null);
	const initPromiseRef = useRef<Promise<Awaited<ReturnType<typeof CreateMLCEngine>>> | null>(null);

	const [messages, setMessages] = useState<Message[]>([
		{ id: 1, sender: 'bot', text: "Hi! I'm your GreenMirror Assistant." },
		{ id: 2, sender: 'bot', text: 'Ask me anything about sustainability, donations, or events!' },
	]);
	const [input, setInput] = useState<Message['text']>('');
	const [engineStatus, setEngineStatus] = useState<EngineStatus>('idle');
	const [engineError, setEngineError] = useState<string | null>(null);
	const [progressText, setProgressText] = useState<string>('Model idle');
	const [loadPercent, setLoadPercent] = useState<number | null>(null);
	const [isGenerating, setIsGenerating] = useState<boolean>(false);

	useEffect(() => {
		logInfo('Chat engine hook mounted', { modelId, modelLabel, temperature, maxTokens });
	}, [maxTokens, modelId, modelLabel, temperature]);

        const initializeEngine = useCallback(async (): Promise<Awaited<ReturnType<typeof CreateMLCEngine>> | null> => {
                if (engineRef.current) {
                        logInfo('Reusing warm WebLLM instance', { modelId });
                        return engineRef.current;
                }

		if (initPromiseRef.current) {
			logInfo('Awaiting in-flight WebLLM initialization', { modelId });
			return initPromiseRef.current;
		}

		if (typeof window === 'undefined') {
			setEngineStatus('error');
			setEngineError('WebLLM can only run in the browser.');
			return null;
		}

		logInfo('Booting WebLLM runtime', { modelId, modelLabel });
		setEngineStatus('initializing');
		setEngineError(null);
		setProgressText(`Preparing ${modelLabel} runtime...`);
		setLoadPercent(0);

                const loadPromise = CreateMLCEngine(modelId, {
                        initProgressCallback: (report: { progress?: number; text?: string }) => {
                                if (typeof report.progress === 'number') {
                                        const percent = Math.max(0, Math.min(100, Math.round(report.progress * 100)));
                                        setLoadPercent(percent);
                                }

				if (report.text) {
					setProgressText(report.text);
				}
			},
		});

		initPromiseRef.current = loadPromise;

		try {
			const engine = await loadPromise;
			engineRef.current = engine;
			setEngineStatus('ready');
			setProgressText('Model ready');
			setLoadPercent(100);
			logInfo('WebLLM ready', { modelId, modelLabel });
			return engine;
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Failed to initialize WebLLM.';
			logError('WebLLM initialization failed', { modelId, error });
			setEngineStatus('error');
			setEngineError(message);
			return null;
		} finally {
			initPromiseRef.current = null;
		}
	}, [modelId, modelLabel]);

        const handleRetryEngine = useCallback(() => {
                logWarn('Retrying WebLLM initialization', { modelId });
                engineRef.current = null;
                initPromiseRef.current = null;
                setEngineStatus('idle');
                setEngineError(null);
                setProgressText('Retrying model initialization...');
                setLoadPercent(null);
                // Kick off a fresh initialization cycle with the same model id.
                void initializeEngine();
        }, [initializeEngine, modelId]);

        const handleSend = useCallback(async () => {
                const trimmed = input.trim();

                if (!trimmed || isGenerating) {
                        return;
                }

                // Add the user's prompt to the message history before invoking the LLM.
                logInfo('Dispatching user prompt', { modelId, length: trimmed.length });
                const newMsg: Message = {
                        id: Date.now(),
                        sender: 'user',
                        text: trimmed,
		};

		const updatedMessages = [...messages, newMsg];
		setMessages(updatedMessages);
		setInput('');

		const engine = engineRef.current ?? (await initializeEngine());

		if (!engine) {
			return;
		}

		setIsGenerating(true);

		try {
			const chatMessages: ChatCompletionMessageParam[] = [{ role: 'system', content: systemPrompt }, ...updatedMessages.map(toChatMessageParam)];

			const response = await engine.chat.completions.create({
				max_tokens: maxTokens,
				temperature,
				messages: chatMessages,
			});

                        const botText = extractContent(response?.choices?.[0]?.message?.content) ||
                                "I'm still learning how to answer that. Could you try asking another way?";

			setMessages((prev) => [
				...prev,
				{
					id: Date.now() + 1,
					sender: 'bot',
					text: botText,
				},
			]);

			logInfo('LLM response delivered', {
				modelId,
				responseLength: botText.length,
				totalMessages: messages.length + 1,
			});
		} catch (error) {
			const fallback = error instanceof Error ? error.message : 'Unknown error occurred.';

                        setMessages((prev) => [
                                ...prev,
                                {
                                        id: Date.now() + 1,
                                        sender: 'bot',
                                        text: `Sorry, I ran into an issue: ${fallback}`,
                                },
                        ]);
			setEngineStatus('error');
			setEngineError(fallback);
			logError('LLM generation failed', { modelId, error });
		} finally {
			setIsGenerating(false);
		}
	}, [initializeEngine, input, isGenerating, messages, maxTokens, modelId, systemPrompt, temperature]);

	const trimmedInput = input.trim();
	const isSendDisabled = !trimmedInput || isGenerating || engineStatus !== 'ready';
	const placeholderText = engineStatus === 'ready' ? 'Type your message...' : `GreenMirror AI (${modelLabel}) is loading...`;
	const statusText =
		engineStatus === 'error' && engineError
			? engineError
			: engineStatus === 'initializing'
				? `Loading GreenMirror AI (${modelLabel})${typeof loadPercent === 'number' ? ` - ${loadPercent}%` : ''}${progressText ? ` - ${progressText}` : ''}`
				: isGenerating
					? `Generating a sustainable suggestion with ${modelLabel}...`
					: null;
	const showStatusBanner = Boolean(statusText);
	const indicatorColor =
		engineStatus === 'error'
			? 'bg-red-500'
			: engineStatus === 'initializing'
				? 'bg-amber-500'
				: isGenerating
					? 'bg-green-500'
					: 'bg-green-500';
	const indicatorAnimation = engineStatus === 'ready' && !isGenerating ? '' : 'animate-pulse';

	const scrollToBottom = useCallback(() => {
		if (!chatBodyRef.current) {
			return;
		}

		chatBodyRef.current.scrollTo({
			top: chatBodyRef.current.scrollHeight,
			behavior: 'smooth',
		});
	}, []);

	const focusInput = useCallback(() => {
		inputRef.current?.focus();
	}, []);

	return {
		modelId,
		modelLabel,
		chatBodyRef,
		inputRef,
		messages,
		input,
		setInput,
		engineStatus,
		engineError,
		progressText,
		loadPercent,
		isGenerating,
		initializeEngine,
		handleRetryEngine,
		handleSend,
		scrollToBottom,
		focusInput,
		isSendDisabled,
		placeholderText,
		showStatusBanner,
		statusText,
		indicatorColor,
		indicatorAnimation,
	};
};

type ChatWindowProps = {
        variant: ChatbotVariant;
        title?: string;
        onClose?: () => void;
        className?: string;
        chat: ReturnType<typeof useChatbotEngine>;
};

// Shared UI template used by both the floating launcher and the full-screen
// experience. Receives all behaviour via the custom hook.
const ChatWindow = ({ variant, title = 'GreenMirror AI', onClose, className = '', chat }: ChatWindowProps) => {
	const {
		modelLabel,
		chatBodyRef,
		inputRef,
		messages,
		input,
		setInput,
		isSendDisabled,
		placeholderText,
		showStatusBanner,
		statusText,
		indicatorColor,
		indicatorAnimation,
		isGenerating,
		engineStatus,
		handleRetryEngine,
		handleSend,
	} = chat;

	const isFullscreen = variant === 'fullscreen';

	const containerClasses = isFullscreen
		? 'flex h-full min-h-[32rem] w-full flex-col rounded-3xl border border-green-100 bg-white/95 backdrop-blur-xl shadow-2xl'
		: 'mb-4 flex h-96 w-80 flex-col rounded-xl bg-white/95 backdrop-blur-md shadow-2xl';

	const headerClasses = isFullscreen ? 'px-6 py-4 bg-gradient-to-r from-green-600 to-emerald-500' : 'px-4 py-3 bg-green-600';
	const bodyPadding = isFullscreen ? 'p-4 md:p-6 text-base' : 'p-2 text-sm';
	const inputPadding = isFullscreen ? 'px-6' : 'px-4';
	const sendButtonPadding = isFullscreen ? 'p-3' : 'p-2';
	const sendIconSize = isFullscreen ? 'size-5' : 'size-4';

	return (
		<div className={`${containerClasses} ${className}`}>
			<div className={`flex items-center justify-between text-white ${headerClasses}`}>
				<div>
					<h3 className='font-semibold'>{title}</h3>
					{isFullscreen && <p className='text-sm text-green-50/80'>Powered by WebLLM ({modelLabel})</p>}
				</div>

                                {onClose && (
                                        <button
                                                type='button'
                                                onClick={onClose}
                                                className='select-none rounded-full p-1 text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70'
                                                aria-label='Close chat window'
                                        >
                                                <X className='size-5' aria-hidden='true' />
                                        </button>
                                )}
			</div>

			<div ref={chatBodyRef} className={`hide-scrollbar flex-1 overflow-y-auto bg-gradient-to-b from-white to-green-50 ${bodyPadding}`}>
				<div className='space-y-2'>
					<AnimatePresence>
						{messages.map((message) => (
							<motion.div
								key={message.id}
								initial={{ opacity: 0, y: 10 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0, y: -10 }}
								transition={{ duration: 0.2 }}
								className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
							>
								<div
									className={`rounded-lg px-4 py-2 leading-snug ${
										message.sender === 'user'
											? 'max-w-[85%] rounded-br-none bg-green-600 text-white'
											: 'max-w-[85%] rounded-bl-none bg-gray-700 text-white'
									}`}
								>
									{message.text}
								</div>
							</motion.div>
						))}

						{isGenerating && (
							<motion.div
								key='typing-indicator'
								initial={{ opacity: 0, y: 10 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0, y: -10 }}
								transition={{ duration: 0.2 }}
								className='flex justify-start'
							>
								<div className='max-w-[75%] rounded-lg rounded-bl-none bg-gray-600/90 px-4 py-2 text-white'>
									<div className='flex items-center gap-2 text-xs uppercase tracking-wide text-white/70'>
										<span>GreenMirror AI</span>
										<span className='flex items-center gap-1'>
											{[0, 1, 2].map((dot) => (
												<span
													key={dot}
													className='h-2 w-2 rounded-full bg-white/80 animate-bounce'
													style={{ animationDelay: `${dot * 0.15}s` }}
												/>
											))}
										</span>
									</div>
								</div>
							</motion.div>
						)}
					</AnimatePresence>
				</div>
			</div>

			{showStatusBanner && (
				<div className='border-t border-gray-100 bg-white/80 px-4 py-2 text-xs text-gray-600'>
					<div className='flex items-center justify-between gap-3'>
						<div className='flex items-center gap-2'>
							<span className={`inline-block size-2 rounded-full ${indicatorColor} ${indicatorAnimation}`} />
							<span className='line-clamp-2'>{statusText}</span>
						</div>

						{engineStatus === 'error' && (
							<button
								type='button'
								onClick={handleRetryEngine}
								className='text-green-600 font-semibold transition-colors duration-200 hover:text-green-700'
							>
								Retry
							</button>
						)}
					</div>
				</div>
			)}

			<div className='border-t border-gray-200 bg-white'>
				<div className={`relative flex items-center ${inputPadding} py-4`}>
					<input
						ref={inputRef}
						type='text'
						value={input}
						onChange={(e) => setInput(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === 'Enter' && !isSendDisabled) {
								e.preventDefault();
								void handleSend();
							}
						}}
						placeholder={placeholderText}
						className={`w-full border-none bg-transparent focus:outline-none disabled:text-gray-400 ${isFullscreen ? 'text-base' : 'text-sm'}`}
						disabled={engineStatus === 'error'}
					/>

                                        <button
                                                type='button'
                                                onClick={() => void handleSend()}
                                                disabled={isSendDisabled}
                                                className={`select-none rounded-md transition-all duration-300 ease-in-out ${sendButtonPadding} ${
                                                        isSendDisabled ? 'cursor-not-allowed bg-gray-100 text-gray-400' : 'cursor-pointer text-green-600 hover:bg-green-100 active:scale-95'
                                                }`}
                                                aria-label='Send message'
                                        >
                                                <Send className={sendIconSize} aria-hidden='true' />
                                        </button>
				</div>
			</div>
		</div>
	);
};

// Floating launcher that keeps a compact chat window anchored in the corner.
const Chatbot = () => {
        const chat = useChatbotEngine();
        const { initializeEngine, scrollToBottom, focusInput, messages } = chat;
        const [isChatOpen, setIsChatOpen] = useState<boolean>(false);

	useEffect(() => {
                if (isChatOpen) {
                        void initializeEngine();
                }
        }, [isChatOpen, initializeEngine]);

	useEffect(() => {
		if (!isChatOpen) {
			return;
		}

		const timeout = window.setTimeout(() => {
			scrollToBottom();
			focusInput();
		}, 150);

		return () => window.clearTimeout(timeout);
	}, [isChatOpen, scrollToBottom, focusInput]);

	useEffect(() => {
		if (!isChatOpen) {
			return;
		}

		const timeout = window.setTimeout(() => {
			scrollToBottom();
		}, 100);

		return () => window.clearTimeout(timeout);
	}, [isChatOpen, messages, scrollToBottom]);

        const handleToggle = () => {
                setIsChatOpen((prev) => !prev);
        };

	const handleClose = () => {
		setIsChatOpen(false);
	};

	return (
		<div className='fixed bottom-6 left-6 z-50 flex flex-col items-start gap-4'>
			<AnimatePresence>
				{isChatOpen && (
					<motion.div
						key='chat'
						initial={{ opacity: 0, y: 40, scale: 0.95 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 20, scale: 0.95 }}
						transition={{ duration: 0.3, ease: 'easeOut' }}
					>
						<ChatWindow variant='floating' title='GreenMirror AI (Mini)' onClose={handleClose} chat={chat} />
					</motion.div>
				)}
			</AnimatePresence>

			<div className='flex flex-col items-start gap-4'>
				<motion.button
					type='button'
					onClick={handleToggle}
					whileHover={{ scale: 1.1 }}
					whileTap={{ scale: 0.9 }}
					className='select-none cursor-pointer rounded-full bg-green-600 p-4 shadow-lg transition-all duration-300 ease-in-out hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-300'
					aria-label={isChatOpen ? 'Close chat assistant' : 'Open chat assistant'}
					aria-expanded={isChatOpen}
					aria-haspopup='dialog'
				>
					<MessageCircle className='size-6 text-white' aria-hidden='true' />
				</motion.button>

				<AccessibilityToggle />
			</div>
		</div>
	);
};

type ChatbotFullScreenProps = {
        className?: string;
};

// Full-screen version that runs a larger model when the device has sufficient
// resources. Falls back gracefully if the VRAM heuristic suggests otherwise.
const ChatbotFullScreen = ({ className = '' }: ChatbotFullScreenProps) => {
	const chat = useChatbotEngine({ modelId: FULLSCREEN_MODEL_ID });
	const { initializeEngine, scrollToBottom, focusInput, messages } = chat;
	const [eligibility, setEligibility] = useState<{
		status: 'checking' | 'allowed' | 'blocked';
		vramMB: number | null;
		source: EstimateSource;
	}>({
		status: 'checking',
		vramMB: null,
		source: 'unknown',
	});

	useEffect(() => {
		let cancelled = false;

		const evaluate = async () => {
			const estimate = await estimateVideoMemoryMB();

			if (cancelled) {
				return;
			}

			const shouldBlock = estimate.source === 'device-memory' && estimate.valueMB !== null && estimate.valueMB < MIN_FULLSCREEN_VRAM_MB;
			logInfo('VRAM check finished', {
				source: estimate.source,
				valueMB: estimate.valueMB,
				thresholdMB: MIN_FULLSCREEN_VRAM_MB,
				allowed: !shouldBlock,
			});

			if (shouldBlock) {
				logWarn('Blocking full-screen WebLLM due to low VRAM estimate', {
					source: estimate.source,
					valueMB: estimate.valueMB,
				});
			}

			setEligibility({
				status: shouldBlock ? 'blocked' : 'allowed',
				vramMB: estimate.valueMB,
				source: estimate.source,
			});
		};

		void evaluate();

		return () => {
			cancelled = true;
		};
	}, []);

	const allowFullChat = eligibility.status === 'allowed';

	useEffect(() => {
		if (!allowFullChat) {
			return;
		}

		logInfo('Initializing full-screen WebLLM experience');
		void initializeEngine();
	}, [allowFullChat, initializeEngine]);

	useEffect(() => {
		if (!allowFullChat) {
			return;
		}

		const timeout = window.setTimeout(() => {
			scrollToBottom();
			focusInput();
		}, 150);

		return () => window.clearTimeout(timeout);
	}, [allowFullChat, scrollToBottom, focusInput]);

	useEffect(() => {
		if (!allowFullChat) {
			return;
		}

		const timeout = window.setTimeout(() => {
			scrollToBottom();
		}, 120);

		return () => window.clearTimeout(timeout);
	}, [allowFullChat, messages, scrollToBottom]);

	if (eligibility.status === 'checking') {
		return (
			<div className={`flex h-full min-h-[20rem] flex-col items-center justify-center rounded-3xl border border-green-100 bg-white/70 p-6 text-center ${className}`}>
				<div className='flex flex-col items-center gap-3 text-gray-600'>
					<span className='inline-flex size-10 animate-spin rounded-full border-2 border-green-200 border-t-green-600' />
					<p className='text-sm font-medium'>Checking graphics memory for the full-screen assistant…</p>
				</div>
			</div>
		);
	}

	if (eligibility.status === 'blocked') {
		return (
			<div className={`flex h-full min-h-[22rem] flex-col gap-4 rounded-3xl border border-amber-200 bg-white/90 p-8 text-center shadow-inner ${className}`}>
				<h3 className='text-xl font-semibold text-amber-700'>Full-screen AI needs more VRAM</h3>
				<p className='text-sm text-gray-600'>
					We detected approximately {eligibility.vramMB?.toLocaleString() ?? 'an unknown amount of'} MB of video memory via {describeEstimateSource(eligibility.source)}. This view requires at least {MIN_FULLSCREEN_VRAM_MB.toLocaleString()} MB before loading the larger WebLLM model.
				</p>
				<p className='text-sm text-gray-600'>
					You can keep chatting through the floating bubble in the lower-left corner or revisit this page from a higher-powered device to unlock the full-screen experience.
				</p>
			</div>
		);
	}

	const title = `GreenMirror AI (${chat.modelLabel || FULLSCREEN_MODEL_LABEL})`;

	return <ChatWindow variant='fullscreen' title={title} className={className} chat={chat} />;
};

export { Chatbot, ChatbotFullScreen };
