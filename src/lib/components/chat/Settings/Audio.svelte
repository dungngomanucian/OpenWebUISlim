<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { createEventDispatcher, onMount, getContext } from 'svelte';

	import { user, settings, config, visibleControls } from '$lib/stores';
	import { getVoices as _getVoices } from '$lib/apis/audio';

	import Switch from '$lib/components/common/Switch.svelte';
	import Tooltip from '$lib/components/common/Tooltip.svelte';
	import UserSettingField from './UserSettingField.svelte';
	import UserSettingRow from './UserSettingRow.svelte';
	import SettingsSelect from '$lib/components/common/SettingsSelect.svelte';
	import UserSettingSection from './UserSettingSection.svelte';
	const dispatch = createEventDispatcher();

	const i18n = getContext('i18n');

	export let saveSettings: Function;

	// Audio
	let conversationMode = false;
	let speechAutoSend = false;
	let responseAutoPlayback = false;
	let nonLocalVoices = false;

	let STTEngine = '';
	let STTLanguage = '';

	let voices = [];
	let voice = '';

	// Audio speed control
	let playbackRate = 1;
	const inputClass =
		'h-7 w-full rounded-lg border border-base-100/50 bg-base-50/40 px-2 text-xs text-base-700 outline-hidden transition-colors placeholder:text-base-300 focus:border-blue-400 dark:border-base-0/[0.04] dark:bg-base-0/[0.03] dark:text-base-300 dark:placeholder:text-base-700 dark:focus:border-blue-500';

	const getVoices = async () => {
		if ($config.audio.tts.engine === '') {
			const getVoicesLoop = setInterval(async () => {
				voices = await speechSynthesis.getVoices();

				// do your loop
				if (voices.length > 0) {
					clearInterval(getVoicesLoop);
				}
			}, 100);
		} else {
			const res = await _getVoices(localStorage.token).catch((e) => {
				toast.error(`${e}`);
			});

			if (res) {
				console.log(res);
				voices = res.voices;
			}
		}
	};

	const setResponseAutoPlayback = async (enabled: boolean) => {
		responseAutoPlayback = enabled;
		saveSettings({ responseAutoPlayback: responseAutoPlayback });
	};

	const setSpeechAutoSend = async (enabled: boolean) => {
		speechAutoSend = enabled;
		saveSettings({ speechAutoSend: speechAutoSend });
	};

	onMount(async () => {
		playbackRate = $settings.audio?.tts?.playbackRate ?? 1;
		conversationMode = $settings.conversationMode ?? false;
		speechAutoSend = $settings.speechAutoSend ?? false;
		responseAutoPlayback = $settings.responseAutoPlayback ?? false;

		STTEngine = $settings?.audio?.stt?.engine ?? '';
		STTLanguage = $settings?.audio?.stt?.language ?? '';

		if ($settings?.audio?.tts?.defaultVoice === $config.audio.tts.voice) {
			voice = $settings?.audio?.tts?.voice ?? $config.audio.tts.voice ?? '';
		} else {
			voice = $config.audio.tts.voice ?? '';
		}

		nonLocalVoices = $settings.audio?.tts?.nonLocalVoices ?? false;

		await getVoices();
	});
</script>

<form
	id="tab-audio"
	class="flex flex-col h-full justify-between text-sm"
	on:submit|preventDefault={async () => {
		saveSettings({
			audio: {
				stt: {
					engine: STTEngine !== '' ? STTEngine : undefined,
					language: STTLanguage !== '' ? STTLanguage : undefined
				},
				tts: {
					playbackRate: playbackRate,
					voice: voice !== '' ? voice : undefined,
					defaultVoice: $config?.audio?.tts?.voice ?? '',
					nonLocalVoices: $config.audio.tts.engine === '' ? nonLocalVoices : undefined
				}
			}
		});
		dispatch('save');
	}}
>
	<h2 class="text-sm font-medium text-base-900 dark:text-base-0 mb-4">
		{$i18n.t('settings.personal.audio.title')}
	</h2>

	<div class="flex-1 min-h-0 overflow-y-auto scrollbar-hover pr-1.5">
		<UserSettingSection title={$i18n.t('settings.personal.audio.sections.sttSettings.title')} first>
			{#if $config.audio.stt.engine !== 'web'}
				{#if $visibleControls['settings.speech_to_text_engine']}
					<UserSettingRow
						label={$i18n.t('settings.personal.audio.speechToTextEngine.label')}
						description={$i18n.t('settings.personal.audio.speechToTextEngine.description')}
					>
						<SettingsSelect
							bind:value={STTEngine}
							ariaLabel={$i18n.t('settings.personal.audio.speechToTextEngine.label')}
							placeholder={$i18n.t('Select an engine')}
						>
							<option value="">{$i18n.t('Default')}</option>
							<option value="web">{$i18n.t('Web API')}</option>
						</SettingsSelect>
					</UserSettingRow>
				{/if}

				<UserSettingRow
					label={$i18n.t('settings.personal.audio.language.label')}
					description={$i18n.t('settings.personal.audio.language.description')}
				>
					<Tooltip
						content={$i18n.t(
							'The language of the input audio. Supplying the input language in ISO-639-1 (e.g. en) format will improve accuracy and latency. Leave blank to automatically detect the language.'
						)}
						placement="top"
					>
						<input
							type="text"
							bind:value={STTLanguage}
							aria-label={$i18n.t('Speech-to-Text Language')}
							placeholder={$i18n.t('e.g. en')}
							class="h-7 w-24 rounded-lg border border-base-100/50 bg-base-50/40 px-2 text-right text-xs text-base-700 outline-hidden transition-colors placeholder:text-base-300 focus:border-blue-400 dark:border-base-0/[0.04] dark:bg-base-0/[0.03] dark:text-base-300 dark:placeholder:text-base-700 dark:focus:border-blue-500"
						/>
					</Tooltip>
				</UserSettingRow>
			{/if}

			<UserSettingRow
				let:labelId
				label={$i18n.t('settings.personal.audio.instantAutoSendAfterVoiceTranscription.label')}
				description={$i18n.t(
					'settings.personal.audio.instantAutoSendAfterVoiceTranscription.description'
				)}
			>
				<Switch
					ariaLabelledbyId={labelId}
					state={speechAutoSend}
					ariaLabel={$i18n.t(
						'settings.personal.audio.instantAutoSendAfterVoiceTranscription.label'
					)}
					on:change={(event) => {
						setSpeechAutoSend(event.detail);
					}}
				/>
			</UserSettingRow>
		</UserSettingSection>

		<UserSettingSection title={$i18n.t('settings.personal.audio.sections.ttsSettings.title')}>
			<UserSettingRow
				let:labelId
				label={$i18n.t('settings.personal.audio.autoPlaybackResponse.label')}
				description={$i18n.t('settings.personal.audio.autoPlaybackResponse.description')}
			>
				<Switch
					ariaLabelledbyId={labelId}
					state={responseAutoPlayback}
					ariaLabel={$i18n.t('settings.personal.audio.autoPlaybackResponse.label')}
					on:change={(event) => {
						setResponseAutoPlayback(event.detail);
					}}
				/>
			</UserSettingRow>

			<UserSettingRow
				label={$i18n.t('settings.personal.audio.speechPlaybackSpeed.label')}
				description={$i18n.t('settings.personal.audio.speechPlaybackSpeed.description')}
			>
				<div class="relative flex items-center gap-1.5 text-xs text-base-400 dark:text-base-600">
					<input
						type="number"
						min="0"
						step="0.01"
						bind:value={playbackRate}
						aria-label={$i18n.t('settings.personal.audio.speechPlaybackSpeed.label')}
						class="h-7 w-16 rounded-lg border border-base-100/50 bg-base-50/40 px-2 text-right text-xs text-base-700 outline-hidden transition-colors focus:border-blue-400 dark:border-base-0/[0.04] dark:bg-base-0/[0.03] dark:text-base-300 dark:focus:border-blue-500"
					/>
					x
				</div>
			</UserSettingRow>
		</UserSettingSection>

		{#if $config.audio.tts.engine === ''}
			<UserSettingSection title={$i18n.t('settings.personal.audio.sections.voice.title')}>
				<UserSettingField
					label={$i18n.t('settings.personal.audio.browserVoice.label')}
					description={$i18n.t('settings.personal.audio.browserVoice.description')}
				>
					<SettingsSelect
						bind:value={voice}
						className="w-full"
						ariaLabel={$i18n.t('settings.personal.audio.sections.voice.title')}
					>
						<option value="" selected={voice !== ''}>{$i18n.t('Default')}</option>
						{#each voices.filter((v) => nonLocalVoices || v.localService === true) as _voice}
							<option
								value={_voice.voiceURI}
								class="bg-base-100 dark:bg-base-700"
								selected={voice === _voice.voiceURI}>{_voice.name}</option
							>
						{/each}
					</SettingsSelect>
				</UserSettingField>
				<UserSettingRow
					let:labelId
					label={$i18n.t('settings.personal.audio.allowNonLocalVoices.label')}
					description={$i18n.t('settings.personal.audio.allowNonLocalVoices.description')}
				>
					<Switch ariaLabelledbyId={labelId} bind:state={nonLocalVoices} />
				</UserSettingRow>
			</UserSettingSection>
		{:else if $config.audio.tts.engine !== ''}
			<UserSettingSection title={$i18n.t('settings.personal.audio.sections.voice.title')}>
				<UserSettingField
					label={$i18n.t('settings.personal.audio.serviceVoice.label')}
					description={$i18n.t('settings.personal.audio.serviceVoice.description')}
				>
					<input
						list="voice-list"
						class={inputClass}
						bind:value={voice}
						aria-label={$i18n.t('settings.personal.audio.sections.voice.title')}
						placeholder={$i18n.t('Select a voice')}
					/>

					<datalist id="voice-list">
						{#each voices as voice}
							<option value={voice.id}>{voice.name}</option>
						{/each}
					</datalist>
				</UserSettingField>
			</UserSettingSection>
		{/if}
	</div>

	<div class="shrink-0 flex justify-end text-sm font-normal">
		<button
			class="flex h-7 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-base-900 px-2.5 text-xs font-normal text-base-0 transition hover:bg-base-1000 disabled:opacity-60 dark:bg-base-100 dark:text-base-900 dark:hover:bg-base-0"
			type="submit"
		>
			{$i18n.t('Save')}
		</button>
	</div>
</form>
