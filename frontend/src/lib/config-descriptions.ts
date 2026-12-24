/**
 * Help text for the instance editor's settings, in ASD-STE100: short
 * sentences, active voice, one meaning for each word. The label has the unit
 * and the input shows the default, so these say what a setting does and when
 * to change it.
 */

export const GLOBAL_TOOLTIPS = {
  statsFilepath: "rtl_airband writes channel statistics to this file at regular intervals. If this field is empty, there are no statistics.",
  fftSize: "The number of frequency bins for each SDR. A larger value gives better frequency resolution but uses more CPU. Use a power of two.",
  pidfile: "The file for the process ID when rtl_airband runs in the background. The panel's services do not use it.",
  shoutMetadataDelay: "The time between a frequency change and the new stream title. Use it to align the title with the audio that the listener hears.",
  tau: "The NFM de-emphasis time constant. A higher value removes more hiss. 0 stops de-emphasis. A device or a channel can have its own value.",
  fmDemod:
    "The calculation that gets audio from NFM signals. fast_atan2 is fast, but it adds a weak third harmonic to CTCSS tones. This harmonic can cause false detections in a tone decoder. atan2 is accurate, but quiet audio can be 4 dB lower. quadri distorts weak signals. A change needs a restart. Needs fork v7.5.0 or newer.",
  multipleDemodThreads: "Each device gets its own demodulator thread. Use this on a multi-core computer that has more than one busy device.",
  multipleOutputThreads: "Each device and each mixer gets its own output thread. Use this when many outputs are active.",
  localtime: "Use the local time zone in file names and logs. If this is off, rtl_airband uses UTC.",
  logScanActivity: "Record each frequency on which a scan channel finds a signal. Use this to adjust the squelch.",
  statsHttpAddress: "The IPv4 address on which rtl_airband supplies the statistics file. Also set the statistics file and the HTTP port.",
  statsHttpPort: "The TCP port for the statistics, from 1 to 65535. Also set the HTTP address.",
  rdioScannerQueueDepth: "The maximum number of rdio-scanner uploads that can wait. When the queue is full, rtl_airband discards new uploads.",
  controlSocketPath: "The path of the socket that the panel uses to change settings without a restart. After you set this path, restart the instance one time.",
} as const;

export const INSTANCE_OPTIONS_TOOLTIPS = {
  jsonLogging: "rtl_airband writes each log line as JSON. The panel can show the two formats. A change restarts the instance.",
  serviceUser: "The user account that runs this instance. If you use a control socket, this must be the same user that runs the panel. If this field is empty, root runs the instance.",
  serviceGroup: "The group that runs this instance. Also set the service user.",
} as const;

export const DEVICE_TOOLTIPS = {
  type: "The type of SDR. It controls which settings are available.",
  mode: "Multichannel receives all channels in one SDR window at the same time. Scan receives one frequency at a time, and the frequencies can be far apart.",
  serial: "The USB serial number of the SDR. Use this instead of the index, because the index can change after a restart of the computer.",
  index: "The position of the SDR in the USB list. The first SDR is 0. rtl_airband uses this only when there is no serial number.",
  gain: "The tuner gain. A higher value makes weak signals stronger but also increases the noise. If the gain is too high, strong signals become distorted.",
  gainSoapy: "One value in dB, or a value for each gain stage, for example LNA=32,VGA=20. If this field is empty, the SDR controls the gain automatically.",
  centerfreq: "The center of the SDR window. All channels of this device must be in this window.",
  sampleRate: "The width of the SDR window. A higher value lets you put channels farther apart but uses more CPU.",
  correctionPpm: "The correction for the frequency error of the SDR, in parts per million.",
  correctionHz: "The correction for the frequency error of the SDR, in Hz. The mirisdr driver works only with fork versions before v7.1.0.",
  autoPpm:
    "rtl_airband measures the frequency error of the signals that it receives and adjusts the correction in small steps. Each restart starts from the correction in this config. To keep the new value, use Save to config on the Hardware page. Standby lets you turn this on later without a restart. Needs fork v6.6.0 or newer.",
  autoPpmInterval: "The time between adjustments, from 5 to 86400 seconds. A longer interval uses more transmissions for each adjustment.",
  autoPpmMaxPpm: "The largest correction that rtl_airband can set, from 1 to 100 ppm. The correction in this config must be in this limit.",
  autoPpmMaxStep: "The largest change in one adjustment, from 1 to 100 ppm. A smaller step is slower, but one incorrect transmitter has less effect.",
  autoPpmMinVoters:
    "The number of channels that must show the same error before rtl_airband makes an adjustment, from 1 to 32. Use 2 when the channels receive many different radios. In scan mode, use 1. Needs fork v7.3.0 or newer.",
  autoPpmDeadbandHz: "rtl_airband ignores an error that is smaller than this value, from 0 to 1000 Hz. It always ignores an error of less than 1 ppm. Needs fork v7.3.0 or newer.",
  tauDevice: "The NFM de-emphasis time constant for all channels of this device. A channel can have its own value.",
  buffers: "The number of USB buffers. Usually, keep this field empty. Fork v7.2.0 and newer then calculate the number. Older versions use 10.",
  bufferSize: "The size of each USB transfer. Use a multiple of 512. Usually, keep this field empty. A change needs a restart. Needs fork v7.2.0 or newer.",
  numBuffers: "The number of USB buffers. Increase it only if the statistics show buffer overflows.",
  deviceString: "The driver and the SDR for SoapySDR. Put a comma between the items, for example driver=rtlsdr,serial=00000001.",
  channel: "The receive channel of the SDR. Most SDRs have only channel 0.",
  antenna: "The antenna port of the SDR. If this field is empty, the SDR uses its default port.",
  disable: "Off: rtl_airband ignores this device. The settings stay in the config.",
  reserveChannels: "The number of empty channel positions. With these, you can add channels later without a restart. A change to this value needs a restart.",
  tunerBandwidth: "The bandwidth of the tuner filter in the SDR. This is not the bandwidth of a channel. If this field is empty, rtl_airband sets it automatically.",
} as const;

export const CHANNEL_TOOLTIPS = {
  freq: "The frequency that this channel receives. It must be in the SDR window.",
  freqs: "The frequencies to scan, in sequence. They can be far apart.",
  label: "The name of the channel. The panel, the logs and the stream titles show it.",
  labels: "A name for each frequency, in the same sequence as the frequencies. The logs and the stream titles show the name.",
  modulation: "Use am for aircraft radio. Use nfm for most land and marine radio.",
  modulations: "The modulation for each frequency, in the same sequence as the frequencies. These values replace the one modulation above.",
  afc: "Automatic frequency control. rtl_airband can move to an adjacent frequency bin if the signal is stronger there. A higher value makes this occur more easily. 0 stops it.",
  bandwidth: "The width of the channel filter. It decreases hiss and interference from adjacent channels. If this field is empty, rtl_airband uses its default filter.",
  ampfactor: "The volume of the channel. A value below 1 decreases the volume. A value above 1 increases it.",
  ctcss: "The squelch opens only when the signal has this tone. The tone stays in the audio. To remove it, also set a notch filter. For one frequency in a scan list, 0 stops this function.",
  notch: "The frequency of a tone to remove from the audio, for example a CTCSS tone. For one frequency in a scan list, 0 stops the filter.",
  notchQ: "The sharpness of the notch filter. A higher value removes a narrower part of the audio.",
  squelchThreshold:
    "The signal level that opens the squelch, always below 0. Use this for a channel that transmits continuously, such as ATIS. For one frequency in a scan list, 0 selects automatic squelch. Do not also set the squelch SNR.",
  squelchSnrThreshold:
    "How far a signal must be above the noise to open the squelch. The automatic value is approximately 10 dB. 0 keeps the squelch open. For one frequency in a scan list, -1 selects the automatic value. Do not also set the squelch level.",
  highpass: "Removes audio below this frequency, such as hum, from MP3 outputs. 0 stops the filter.",
  lowpass: "Removes audio above this frequency, such as hiss, from MP3 outputs. 0 stops the filter.",
  ppmReference:
    "Clear this for a digital channel that has no carrier, such as a P25 control channel. Its frequency readings can make the correction incorrect. The channel continues to play and record.",
  tauChannel: "The NFM de-emphasis time constant for this channel. If this field is empty, the channel uses the value of the device.",
  disable: "Off: rtl_airband ignores this channel. The settings stay in the config.",
  state: "Off: rtl_airband ignores this channel. Standby: the channel is loaded but off, and you can turn it on without a restart.",
} as const;

export const OUTPUT_TOOLTIPS = {
  pulseServer: "The address of the PulseAudio server. If this field is empty, rtl_airband uses the default server.",
  pulseSink: "The PulseAudio output device. If this field is empty, rtl_airband uses the default device.",
  pulseName: "The application name that PulseAudio shows.",
  streamName: "The stream name that PulseAudio shows. If this field is empty, rtl_airband uses the channel frequency.",
  continuous: "Continue to send audio when the squelch is closed. The output then contains silence between transmissions.",
  fileDirectory: "The folder for the recordings. rtl_airband makes it if it does not exist.",
  filenameTemplate: "The start of each file name. rtl_airband adds the date and the time.",
  minRxSeconds: "rtl_airband deletes a file if its transmission is shorter than this. This applies only when each transmission has a new file.",
  splitTxDropShorterThan:
    "rtl_airband deletes a recording if the full transmission is shorter than this. Use it to remove short noise. If this field is empty, the instance setting applies. 0 keeps all recordings.",
  postWriteScript: "A script that runs after each file is complete. The script gets the file path as an argument.",
  splitOnTransmission: "Make a new file for each transmission. If this is off, one file contains many transmissions.",
  includeFreq: "Put the channel frequency in the file name.",
  append: "If a file with the same name exists, add the audio to it. If this is off, rtl_airband replaces the file.",
  datedSubdirectories: "Put the recordings of each date in a different folder.",
  icecastServer: "The host name or the IP address of the Icecast server.",
  port: "The TCP port of the Icecast server.",
  mountpoint: "The path of this stream on the Icecast server, for example /tower.mp3.",
  username: "The Icecast source user name. Usually, this is source.",
  password: "The Icecast source password for this mountpoint.",
  icecastName: "The stream name that listeners see.",
  genre: "The type of content that listeners see.",
  description: "The stream description that listeners see.",
  sendScanFreqTags: "In scan mode, the stream title shows the current frequency or its label. This has no effect in multichannel mode.",
  sendTxTags: "During a transmission, the stream title shows the label of the channel. For a mixer, it shows the label of the channel that transmits. This does not work in scan mode.",
  txTagIdleText: "The stream title when there is no transmission, for example Scanning. It applies only when the channel label is the title. Needs fork v7.7.0 or newer.",
  tls: "Use TLS for the connection to the Icecast server. rtl_airband must have a libshout version with TLS.",
  destAddress: "The host name or the IP address that receives the audio.",
  destPort: "The UDP port that receives the audio. You can use a number or a service name.",
  bitDepth: "The format of each audio sample. 32-bit has the best quality. 16-bit and 8-bit use less network capacity.",
  sampleRate: "The sample rate of the audio that rtl_airband sends. If this field is empty, the rate does not change.",
  mixerName: "The mixer that receives the audio of this channel.",
  mixerAmpfactor: "The volume of this channel in the mixer. A value below 1 decreases it. A value above 1 increases it.",
  balance: "The stereo position in the mixer. -1 is left, 0 is center and 1 is right.",
  disable: "Off: rtl_airband ignores this output. The settings stay in the config.",
  rdioScannerEnabled: "Upload each recording to an rdio-scanner server. Each transmission must have a new file.",
  rdioScannerServer: "The host name or the IP address of the rdio-scanner server.",
  rdioScannerPort: "The TCP port of the rdio-scanner server.",
  rdioScannerUseTls: "Use HTTPS for the connection to the rdio-scanner server.",
  rdioScannerApiKey: "The rdio-scanner API key that permits uploads for this system.",
  rdioScannerSystemId: "The rdio-scanner system that receives the upload.",
  rdioScannerSystemLabel: "The system name that rdio-scanner shows.",
  rdioScannerTalkgroupId: "The rdio-scanner talkgroup that receives the upload.",
  rdioScannerTalkgroupLabel: "The talkgroup name that rdio-scanner shows.",
  rdioScannerTalkgroupTag: "The talkgroup category that rdio-scanner shows.",
  rdioScannerTalkgroupGroup: "The group that contains the talkgroup in rdio-scanner.",
  rdioScannerSourceId: "The radio ID that rdio-scanner shows for each call.",
  rdioScannerDeleteAfterUpload: "Delete the MP3 file after a successful upload. If the upload fails, the file stays.",
  rdioScannerTimeoutMs: "The time that rtl_airband waits for the rdio-scanner server. After this time, the upload fails.",
  rdioScannerMaxRetries: "The number of times that rtl_airband tries a failed upload again.",
  mixerRemoteDestPath: "The socket path of the mixer in the other instance. Copy it from the inputs of that mixer. The two instances must be on the same computer.",
  mixerRemoteStreamId: "The number that identifies this channel to the other mixer. It must agree with the stream ID in that mixer. Do not use a negative number.",
} as const;

export const MIXER_TOOLTIPS = {
  name: "The name of the mixer. Channel outputs use this name to send audio here.",
  highpass: "Removes audio below this frequency, such as hum, from MP3 outputs. 0 stops the filter.",
  lowpass: "Removes audio above this frequency, such as hiss, from MP3 outputs. 0 stops the filter.",
  state: "Off: rtl_airband ignores this mixer, and no channel can send audio to it. Standby: the mixer is loaded but off, and you can turn it on without a restart.",
  reserveInputs:
    "The number of empty mixer inputs. With these, you can connect channels later without a restart. Each live change to a connected channel uses one more input, so set a sufficient number.",
  remoteInputsSection: "These inputs receive audio from channels in other instances. The instances must be on the same computer and use the same user account. A change needs a restart.",
  remoteInputListenPath: "The socket path that receives the audio. Put the same path in the mixer_remote output of the other instance.",
  remoteInputStreamId: "The number that identifies the sender. It must agree with the stream ID of the sender. Use a different number for each input on the same socket path.",
  remoteInputAmpfactor: "The volume of this input in the mixer. A value below 1 decreases it. A value above 1 increases it.",
  remoteInputBalance: "The stereo position in the mixer. -1 is left, 0 is center and 1 is right.",
  remoteInputLabel: "The name of this input. The stream title can show it.",
} as const;
