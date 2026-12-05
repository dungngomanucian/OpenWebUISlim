<script lang="ts">
	import { getContext, onMount } from 'svelte';
	import { fly } from 'svelte/transition';

	import { config, user, tools as _tools, mobile, knowledge, visibleControls } from '$lib/stores';
	import { getKnowledgeBases } from '$lib/apis/knowledge';


	import Dropdown from '$lib/components/common/Dropdown.svelte';
	import DropdownMenu from '$lib/components/common/DropdownMenu.svelte';
	import Tooltip from '$lib/components/common/Tooltip.svelte';
	import DocumentArrowUp from '$lib/components/icons/DocumentArrowUp.svelte';
	import DocumentDuplicate from '$lib/components/icons/DocumentDuplicate.svelte';
	import Camera from '$lib/components/icons/Camera.svelte';
	import Viewfinder from '$lib/components/icons/Viewfinder.svelte';
	import Note from '$lib/components/icons/Note.svelte';
	import Clip from '$lib/components/icons/Clip.svelte';
	import ChatBubbleOval from '$lib/components/icons/ChatBubbleOval.svelte';
	import Refresh from '$lib/components/icons/Refresh.svelte';
	import ClockRotateRight from '$lib/components/icons/ClockRotateRight.svelte';
	import Database from '$lib/components/icons/Database.svelte';
	import ChevronRight from '$lib/components/icons/ChevronRight.svelte';
	import ChevronLeft from '$lib/components/icons/ChevronLeft.svelte';
	import PageEdit from '$lib/components/icons/PageEdit.svelte';
	import Chats from './InputMenu/Chats.svelte';
	import Files from './InputMenu/Files.svelte';
	import Notes from './InputMenu/Notes.svelte';
	import Knowledge from './InputMenu/Knowledge.svelte';
	import AttachWebpageModal from './AttachWebpageModal.svelte';
	import GlobeAlt from '$lib/components/icons/GlobeAlt.svelte';
	import Mic from '$lib/components/icons/Mic.svelte';
	import CursorArrowRays from '$lib/components/icons/CursorArrowRays.svelte';

	const i18n: any = getContext('i18n');

	export let chatId: string = '';
	export let files = [];

	export let selectedModels: string[] = [];
	export let fileUploadCapableModels: string[] = [];
	export let visionCapableModels: string[] = [];

	export let screenCaptureHandler: Function;
	export let uploadFilesHandler: Function;
	export let inputFilesHandler: Function;


	export let onUpload: Function;
	export let onClose: Function;
	export let toolApprovalMode = 'full';
	export let onToolApprovalModeChange: Function = () => {};
	// Audio recording actions; the composer decides where the recording goes.
	export let recordActions: {
		record: () => void;
		captureAudio: () => void;
	} | null = null;

	export let show = false;
	export let tab = '';
	export let closeOnOutsideClick = true;
	$: if (!show) tab = '';
	$: hasInternalList = [
		'tools',
		'skills',
		'image',
		'video',
		'files',
		'notes',
		'knowledge',
		'chats',
		'terminal',
		'directory'
	].includes(tab);

	$: showImageCapture = visionCapableModels.length > 0 && $visibleControls['chat.capture'];
	$: showCapture = showImageCapture || !!recordActions;

	let showAttachWebpageModal = false;
	$: showAddContext =
		$visibleControls['chat.attach_webpage'] ||
		$visibleControls['chat.attach_files'] ||
		(($config?.features?.enable_notes ?? false) &&
			($user?.role === 'admin' || ($user?.permissions?.features?.notes ?? true)) &&
			$visibleControls['chat.attach_notes']) ||
		$visibleControls['chat.attach_knowledge'] ||
		$visibleControls['chat.reference_chats'];
	$: toolApprovalModes = [
		{
			value: 'full',
			label: $i18n.t('Full access'),
			description: $i18n.t('Run tools without asking for approval.')
		},
		{
			value: 'ask',
			label: $i18n.t('Ask for approval'),
			description: $i18n.t('Stop before each tool call until you allow or deny it.')
		},
		...($config?.features?.enable_tool_permissions_auto
			? [
					{
						value: 'auto',
						label: $i18n.t('Auto'),
						description: $i18n.t('settings.chat.toolPermissionsAuto.description')
					}
				]
			: [])
	];

	let fileUploadEnabled = true;
	$: fileUploadEnabled =
		fileUploadCapableModels.length === selectedModels.length &&
		($user?.role === 'admin' || $user?.permissions?.chat?.file_upload);

	let webUploadEnabled = true;
	$: webUploadEnabled = $user?.role === 'admin' || ($user?.permissions?.chat?.web_upload ?? true);
	$: toolPermissionsEnabled = $config?.features?.enable_tool_permissions ?? false;

	$: if (!fileUploadEnabled && files.some((file) => file.type !== 'text')) {
		files = files.filter((file) => file.type === 'text');
	}

	const detectMobile = () => {
		const userAgent = navigator.userAgent || navigator.vendor || window.opera;
		return /android|iphone|ipad|ipod|windows phone/i.test(userAgent);
	};

	const handleFileChange = (event) => {
		const inputFiles = Array.from(event.target?.files);
		if (inputFiles && inputFiles.length > 0) {
			console.log(inputFiles);
			inputFilesHandler(inputFiles);
		}
	};

	const onSelect = (item) => {
		if (files.find((f) => f.id === item.id)) {
			return;
		}
		files = [
			...files,
			{
				...item,
				status: 'processed'
			}
		];

		show = false;
	};
</script>

<AttachWebpageModal
	bind:show={showAttachWebpageModal}
	onSubmit={(e) => {
		onUpload(e);
	}}
/>

<!-- Hidden file input used to open the camera on mobile -->
<input
	id="camera-input"
	type="file"
	accept="image/*"
	capture="environment"
	on:change={handleFileChange}
	class="hidden"
/>

<Dropdown
	bind:show
	{closeOnOutsideClick}
	visualViewportAware
	maxHeight={hasInternalList ? '18rem' : undefined}
	contentClass="flex flex-col overflow-hidden!"
	onOpenChange={(state) => {
		if (state === false) {
			onClose();
		}
	}}
>
	<Tooltip content={$i18n.t('More')}>
		<slot />
	</Tooltip>

	<div slot="content" class="flex min-h-0 flex-col">
		<DropdownMenu
			className="w-70 min-h-0 transition {hasInternalList
				? 'flex flex-col overflow-hidden'
				: 'overflow-y-auto overflow-x-hidden scrollbar-thin'}"
		>
			{#if tab === ''}
				<div in:fly={{ x: -20, duration: 150 }}>
					{#if toolPermissionsEnabled}
						<button
							role="menuitem"
							class="flex gap-2 w-full items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal cursor-pointer hover:bg-base-50/40 dark:hover:bg-base-800/40 rounded-xl text-left"
							on:click={() => {
								tab = 'tool_permissions';
							}}
						>
							<svg
								class="size-3.5 shrink-0"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="1.5"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<path d="M12 22C12 22 20 18 20 12V5L12 2L4 5V12C4 18 12 22 12 22Z" />
							</svg>

							<div class="flex items-center w-full justify-between min-w-0">
								<div class="line-clamp-1">
									{$i18n.t('Tool Permissions')}
								</div>

								<div class="flex items-center gap-2 min-w-0">
									<div class="text-xs text-base-500 truncate">
										{$i18n.t(
											toolApprovalModes.find((mode) => mode.value === toolApprovalMode)?.label ??
												'Full access'
										)}
									</div>
									<div class="text-base-500">
										<ChevronRight />
									</div>
								</div>
							</div>
						</button>

						<div class="h-px mx-1 my-1 bg-base-100 dark:bg-base-800"></div>
					{/if}
				</div>
			{/if}

			<slot name="terminal" />

			{#if tab === ''}
				<div in:fly={{ x: -20, duration: 150 }}>
					<Tooltip
						content={fileUploadCapableModels.length !== selectedModels.length
							? $i18n.t('Model(s) do not support file upload')
							: !fileUploadEnabled
								? $i18n.t('You do not have permission to upload files.')
								: ''}
						className="w-full"
					>
						<button
							role="menuitem"
							class="flex w-full gap-2 items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal select-none cursor-pointer hover:bg-base-50/40 dark:hover:bg-base-800/40 rounded-xl text-left {!fileUploadEnabled
								? 'opacity-50'
								: ''}"
							type="button"
							on:click={() => {
								if (fileUploadEnabled) {
									uploadFilesHandler();
									show = false;
								}
							}}
						>
							<Clip />

							<div class="line-clamp-1">{$i18n.t('Upload Files')}</div>
						</button>
					</Tooltip>

					{#if showCapture}
						<button
							role="menuitem"
							type="button"
							class="flex w-full gap-2 items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal cursor-pointer hover:bg-base-50/40 dark:hover:bg-base-800/40 rounded-xl text-left"
							on:click={() => {
								tab = 'capture';
							}}
						>
							<Viewfinder />
							<div class="flex items-center w-full justify-between">
								<div>{$i18n.t('Capture')}</div>
								<div class="text-base-500"><ChevronRight /></div>
							</div>
						</button>
					{/if}

					{#if showAddContext}
						<button
							role="menuitem"
							type="button"
							class="flex w-full gap-2 items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal cursor-pointer hover:bg-base-50/40 dark:hover:bg-base-800/40 rounded-xl text-left"
							on:click={() => {
								tab = 'attachments';
							}}
						>
							<DocumentDuplicate />
							<div class="flex items-center w-full justify-between">
								<div>{$i18n.t('Attachments')}</div>
								<div class="text-base-500"><ChevronRight /></div>
							</div>
						</button>
					{/if}
				</div>
			{:else if tab === 'capture' && showCapture}
				<div in:fly={{ x: 20, duration: 150 }}>
					<button
						role="menuitem"
						type="button"
						class="flex w-full gap-2 items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal cursor-pointer hover:bg-base-50/40 dark:hover:bg-base-800/40 rounded-xl text-left"
						on:click={() => {
							tab = '';
						}}
					>
						<ChevronLeft />
						<div>{$i18n.t('Capture')}</div>
					</button>

					{#if recordActions}
						<!-- i18n:parse cannot see keys passed in as variables, so these keep them in the locale files: $i18n.t('Record') $i18n.t('Capture Audio') -->
						<!-- Earlier wording, kept so i18n:parse does not drop its translations: $i18n.t('Upload Audio') -->
						{#each [{ label: 'Record', icon: Mic, action: recordActions.record }, { label: 'Capture Audio', icon: CursorArrowRays, action: recordActions.captureAudio }] as item}
							<button
								role="menuitem"
								type="button"
								class="flex w-full gap-2 items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal cursor-pointer hover:bg-base-50/40 dark:hover:bg-base-800/40 rounded-xl text-left"
								on:click={() => {
									show = false;
									item.action();
								}}
							>
								<svelte:component this={item.icon} className="size-4" />
								<div class="line-clamp-1">{$i18n.t(item.label)}</div>
							</button>
						{/each}
					{/if}

					{#if showImageCapture}
						<Tooltip
							content={fileUploadCapableModels.length !== selectedModels.length
								? $i18n.t('Model(s) do not support file upload')
								: !fileUploadEnabled
									? $i18n.t('You do not have permission to upload files.')
									: ''}
							className="w-full"
						>
							<button
								role="menuitem"
								class="flex w-full gap-2 items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal select-none cursor-pointer hover:bg-base-50/40 dark:hover:bg-base-800/40 rounded-xl text-left {!fileUploadEnabled
									? 'opacity-50'
									: ''}"
								type="button"
								on:click={() => {
									if (fileUploadEnabled) {
										if (!detectMobile()) {
											screenCaptureHandler();
										} else {
											const cameraInputElement = document.getElementById('camera-input');

											if (cameraInputElement) {
												cameraInputElement.click();
											}
										}
										show = false;
									}
								}}
							>
								<Camera className="size-4" />
								<div class="line-clamp-1">
									{detectMobile() ? $i18n.t('Camera') : $i18n.t('Screenshot')}
								</div>
							</button>
						</Tooltip>
					{/if}
				</div>
			{:else if tab === 'attachments'}
				<div in:fly={{ x: 20, duration: 150 }}>
					<button
						role="menuitem"
						type="button"
						class="flex w-full gap-2 items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal cursor-pointer hover:bg-base-50/40 dark:hover:bg-base-800/40 rounded-xl text-left"
						on:click={() => {
							tab = '';
						}}
					>
						<ChevronLeft />
						<div>{$i18n.t('Attachments')}</div>
					</button>

					{#if $visibleControls['chat.attach_webpage']}
						<Tooltip
							content={!webUploadEnabled
								? $i18n.t('You do not have permission to upload web content.')
								: ''}
							className="w-full"
						>
							<button
								role="menuitem"
								class="flex w-full gap-2 items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal select-none cursor-pointer hover:bg-base-50/40 dark:hover:bg-base-800/40 rounded-xl text-left {!webUploadEnabled
									? 'opacity-50'
									: ''}"
								type="button"
								on:click={() => {
									if (webUploadEnabled) {
										showAttachWebpageModal = true;
										show = false;
									}
								}}
							>
								<GlobeAlt />
								<div class="line-clamp-1">{$i18n.t('Attach Webpage')}</div>
							</button>
						</Tooltip>
					{/if}

					{#if $visibleControls['chat.attach_files']}
						<Tooltip
							content={fileUploadCapableModels.length !== selectedModels.length
								? $i18n.t('Model(s) do not support file upload')
								: !fileUploadEnabled
									? $i18n.t('You do not have permission to upload files.')
									: ''}
							className="w-full"
						>
							<button
								role="menuitem"
								class="flex gap-2 w-full items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal select-none cursor-pointer hover:bg-base-50/40 dark:hover:bg-base-800/40 rounded-xl text-left {!fileUploadEnabled
									? 'opacity-50'
									: ''}"
								on:click={() => {
									if (fileUploadEnabled) {
										tab = 'files';
									}
								}}
							>
								<DocumentArrowUp />

								<div class="flex items-center w-full justify-between">
									<div class="line-clamp-1">
										{$i18n.t('Attach Files')}
									</div>

									<div class="text-base-500">
										<ChevronRight />
									</div>
								</div>
							</button>
						</Tooltip>
					{/if}

					{#if ($config?.features?.enable_notes ?? false) && ($user?.role === 'admin' || ($user?.permissions?.features?.notes ?? true)) && $visibleControls['chat.attach_notes']}
						<Tooltip
							content={fileUploadCapableModels.length !== selectedModels.length
								? $i18n.t('Model(s) do not support file upload')
								: !fileUploadEnabled
									? $i18n.t('You do not have permission to upload files.')
									: ''}
							className="w-full"
						>
							<button
								role="menuitem"
								class="flex gap-2 w-full items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal select-none cursor-pointer hover:bg-base-50/40 dark:hover:bg-base-800/40 rounded-xl text-left {!fileUploadEnabled
									? 'opacity-50'
									: ''}"
								on:click={() => {
									if (fileUploadEnabled) {
										tab = 'notes';
									}
								}}
							>
								<PageEdit />

								<div class="flex items-center w-full justify-between">
									<div class=" line-clamp-1">
										{$i18n.t('Attach Notes')}
									</div>

									<div class="text-base-500">
										<ChevronRight />
									</div>
								</div>
							</button>
						</Tooltip>
					{/if}

					{#if $visibleControls['chat.attach_knowledge']}
						<Tooltip
							content={fileUploadCapableModels.length !== selectedModels.length
								? $i18n.t('Model(s) do not support file upload')
								: !fileUploadEnabled
									? $i18n.t('You do not have permission to upload files.')
									: ''}
							className="w-full"
						>
							<button
								role="menuitem"
								class="flex gap-2 w-full items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal cursor-pointer hover:bg-base-50/40 dark:hover:bg-base-800/40 rounded-xl text-left {!fileUploadEnabled
									? 'opacity-50'
									: ''}"
								on:click={() => {
									if (fileUploadEnabled) {
										tab = 'knowledge';
									}
								}}
							>
								<Database />

								<div class="flex items-center w-full justify-between">
									<div class=" line-clamp-1">
										{$i18n.t('Attach Knowledge')}
									</div>

									<div class="text-base-500">
										<ChevronRight />
									</div>
								</div>
							</button>
						</Tooltip>
					{/if}

					{#if $visibleControls['chat.reference_chats']}
						<Tooltip
							content={fileUploadCapableModels.length !== selectedModels.length
								? $i18n.t('Model(s) do not support file upload')
								: !fileUploadEnabled
									? $i18n.t('You do not have permission to upload files.')
									: ''}
							className="w-full"
						>
							<button
								role="menuitem"
								class="flex gap-2 w-full items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal cursor-pointer hover:bg-base-50/40 dark:hover:bg-base-800/40 rounded-xl text-left {!fileUploadEnabled
									? 'opacity-50'
									: ''}"
								on:click={() => {
									if (fileUploadEnabled) {
										tab = 'chats';
									}
								}}
							>
								<ClockRotateRight />

								<div class="flex items-center w-full justify-between">
									<div class=" line-clamp-1">
										{$i18n.t('Reference Chats')}
									</div>

									<div class="text-base-500">
										<ChevronRight />
									</div>
								</div>
							</button>
						</Tooltip>
					{/if}
				</div>
			{:else if tab === 'tool_permissions'}
				<div class="flex min-h-0 flex-col overflow-hidden" in:fly={{ x: 20, duration: 150 }}>
					<button
						role="menuitem"
						class="flex w-full shrink-0 justify-between gap-2 items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal select-none cursor-pointer rounded-xl hover:bg-base-50/40 dark:hover:bg-base-800/40"
						on:click={() => {
							tab = '';
						}}
					>
						<ChevronLeft />

						<div class="flex items-center w-full justify-between">
							<div>
								{$i18n.t('Tool Permissions')}
							</div>
						</div>
					</button>

					<div class="mt-1 space-y-1">
						{#each toolApprovalModes as mode}
							<Tooltip content={$i18n.t(mode.description)} className="w-full">
								<button
									role="menuitemradio"
									aria-checked={toolApprovalMode === mode.value}
									class="flex gap-2 w-full items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal cursor-pointer hover:bg-base-50/40 dark:hover:bg-base-800/40 rounded-xl text-left"
									on:click={() => {
										toolApprovalMode = mode.value;
										onToolApprovalModeChange(mode.value);
										tab = '';
									}}
								>
									<div class="flex items-center w-full justify-between min-w-0">
										<div class="line-clamp-1">{$i18n.t(mode.label)}</div>
										{#if toolApprovalMode === mode.value}
											<svg
												class="size-3 shrink-0 text-base-500"
												viewBox="0 0 24 24"
												fill="none"
												stroke="currentColor"
												stroke-width="2.5"
												stroke-linecap="round"
												stroke-linejoin="round"
											>
												<polyline points="20 6 9 17 4 12" />
											</svg>
										{/if}
									</div>
								</button>
							</Tooltip>
						{/each}
					</div>
				</div>
			{:else if tab === 'knowledge'}
				<div class="flex min-h-0 flex-col overflow-hidden" in:fly={{ x: 20, duration: 150 }}>
					<button
						role="menuitem"
						class="flex w-full shrink-0 justify-between gap-2 items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal select-none cursor-pointer rounded-xl hover:bg-base-50/40 dark:hover:bg-base-800/40"
						on:click={() => {
							tab = 'attachments';
						}}
					>
						<ChevronLeft />

						<div class="flex items-center w-full justify-between">
							<div>
								{$i18n.t('Knowledge')}
							</div>
						</div>
					</button>

					<Knowledge {onSelect} />
				</div>
			{:else if tab === 'notes'}
				<div class="flex min-h-0 flex-col overflow-hidden" in:fly={{ x: 20, duration: 150 }}>
					<button
						role="menuitem"
						class="flex w-full shrink-0 justify-between gap-2 items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal select-none cursor-pointer rounded-xl hover:bg-base-50/40 dark:hover:bg-base-800/40"
						on:click={() => {
							tab = 'attachments';
						}}
					>
						<ChevronLeft />

						<div class="flex items-center w-full justify-between">
							<div>
								{$i18n.t('Notes')}
							</div>
						</div>
					</button>

					<Notes {onSelect} />
				</div>
			{:else if tab === 'files'}
				<div class="flex min-h-0 flex-col overflow-hidden" in:fly={{ x: 20, duration: 150 }}>
					<button
						role="menuitem"
						class="flex w-full shrink-0 justify-between gap-2 items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal select-none cursor-pointer rounded-xl hover:bg-base-50/40 dark:hover:bg-base-800/40"
						on:click={() => {
							tab = 'attachments';
						}}
					>
						<ChevronLeft />

						<div class="flex items-center w-full justify-between">
							<div>
								{$i18n.t('Files')}
							</div>
						</div>
					</button>

					<Files {onSelect} />
				</div>
			{:else if tab === 'chats'}
				<div class="flex min-h-0 flex-col overflow-hidden" in:fly={{ x: 20, duration: 150 }}>
					<button
						role="menuitem"
						class="flex w-full shrink-0 justify-between gap-2 items-center h-[1.6875rem] px-2 text-[0.8125rem] font-normal select-none cursor-pointer rounded-xl hover:bg-base-50/40 dark:hover:bg-base-800/40"
						on:click={() => {
							tab = 'attachments';
						}}
					>
						<ChevronLeft />

						<div class="flex items-center w-full justify-between">
							<div>
								{$i18n.t('Chats')}
							</div>
						</div>
					</button>

					<Chats {chatId} {onSelect} />
				</div>
			{/if}
			<slot name="integrations" />
		</DropdownMenu>
	</div>
</Dropdown>
