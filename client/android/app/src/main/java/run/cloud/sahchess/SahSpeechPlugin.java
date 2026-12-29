package run.cloud.sahchess;

import android.Manifest;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * Native Android SpeechRecognizer + TextToSpeech Capacitor plugin for Sah Chess.
 * Fixes silent WebView TTS and unavailable WebView SpeechRecognition on Android APK.
 */
@CapacitorPlugin(
    name = "SahSpeech",
    permissions = {
        @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO })
    }
)
public class SahSpeechPlugin extends Plugin {
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private final Map<String, PluginCall> pendingTtsCalls = new HashMap<>();
    private SpeechRecognizer recognizer;
    private boolean listening = false;
    private String pendingLocale = "en-US";

    private static final Map<Character, String> SR_CYR_TO_LAT = new HashMap<>();
    static {
        SR_CYR_TO_LAT.put('А', "A"); SR_CYR_TO_LAT.put('а', "a");
        SR_CYR_TO_LAT.put('Б', "B"); SR_CYR_TO_LAT.put('б', "b");
        SR_CYR_TO_LAT.put('В', "V"); SR_CYR_TO_LAT.put('в', "v");
        SR_CYR_TO_LAT.put('Г', "G"); SR_CYR_TO_LAT.put('г', "g");
        SR_CYR_TO_LAT.put('Д', "D"); SR_CYR_TO_LAT.put('д', "d");
        SR_CYR_TO_LAT.put('Ђ', "Đ"); SR_CYR_TO_LAT.put('ђ', "đ");
        SR_CYR_TO_LAT.put('Е', "E"); SR_CYR_TO_LAT.put('е', "e");
        SR_CYR_TO_LAT.put('Ж', "Ž"); SR_CYR_TO_LAT.put('ж', "ž");
        SR_CYR_TO_LAT.put('З', "Z"); SR_CYR_TO_LAT.put('з', "z");
        SR_CYR_TO_LAT.put('И', "I"); SR_CYR_TO_LAT.put('и', "i");
        SR_CYR_TO_LAT.put('Ј', "J"); SR_CYR_TO_LAT.put('ј', "j");
        SR_CYR_TO_LAT.put('К', "K"); SR_CYR_TO_LAT.put('к', "k");
        SR_CYR_TO_LAT.put('Л', "L"); SR_CYR_TO_LAT.put('л', "l");
        SR_CYR_TO_LAT.put('Љ', "Lj"); SR_CYR_TO_LAT.put('љ', "lj");
        SR_CYR_TO_LAT.put('М', "M"); SR_CYR_TO_LAT.put('м', "m");
        SR_CYR_TO_LAT.put('Н', "N"); SR_CYR_TO_LAT.put('н', "n");
        SR_CYR_TO_LAT.put('Њ', "Nj"); SR_CYR_TO_LAT.put('њ', "nj");
        SR_CYR_TO_LAT.put('О', "O"); SR_CYR_TO_LAT.put('о', "o");
        SR_CYR_TO_LAT.put('П', "P"); SR_CYR_TO_LAT.put('п', "p");
        SR_CYR_TO_LAT.put('Р', "R"); SR_CYR_TO_LAT.put('р', "r");
        SR_CYR_TO_LAT.put('С', "S"); SR_CYR_TO_LAT.put('с', "s");
        SR_CYR_TO_LAT.put('Т', "T"); SR_CYR_TO_LAT.put('т', "t");
        SR_CYR_TO_LAT.put('Ћ', "Ć"); SR_CYR_TO_LAT.put('ћ', "ć");
        SR_CYR_TO_LAT.put('У', "U"); SR_CYR_TO_LAT.put('у', "u");
        SR_CYR_TO_LAT.put('Ф', "F"); SR_CYR_TO_LAT.put('ф', "f");
        SR_CYR_TO_LAT.put('Х', "H"); SR_CYR_TO_LAT.put('х', "h");
        SR_CYR_TO_LAT.put('Ц', "C"); SR_CYR_TO_LAT.put('ц', "c");
        SR_CYR_TO_LAT.put('Ч', "Č"); SR_CYR_TO_LAT.put('ч', "č");
        SR_CYR_TO_LAT.put('Џ', "Dž"); SR_CYR_TO_LAT.put('џ', "dž");
        SR_CYR_TO_LAT.put('Ш', "Š"); SR_CYR_TO_LAT.put('ш', "š");
    }

    private static String transliterateSerbian(String s) {
        StringBuilder sb = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            String rep = SR_CYR_TO_LAT.get(c);
            sb.append(rep != null ? rep : c);
        }
        return sb.toString();
    }

    @Override
    public void load() {
        ensureTtsInitialized(null);
    }

    private void ensureTtsInitialized(Runnable onReady) {
        if (ttsReady && tts != null) {
            if (onReady != null) onReady.run();
            return;
        }
        mainHandler.post(() -> {
            if (tts != null && ttsReady) {
                if (onReady != null) onReady.run();
                return;
            }
            tts = new TextToSpeech(getContext(), status -> {
                ttsReady = (status == TextToSpeech.SUCCESS);
                if (ttsReady && tts != null) {
                    tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                        @Override
                        public void onStart(String utteranceId) {}

                        @Override
                        public void onDone(String utteranceId) {
                            resolveTtsCall(utteranceId);
                        }

                        @Override
                        @Deprecated
                        public void onError(String utteranceId) {
                            resolveTtsCall(utteranceId);
                        }

                        @Override
                        public void onError(String utteranceId, int errorCode) {
                            resolveTtsCall(utteranceId);
                        }
                    });
                }
                if (onReady != null) onReady.run();
            });
        });
    }

    private void resolveTtsCall(String utteranceId) {
        PluginCall call;
        synchronized (pendingTtsCalls) {
            call = pendingTtsCalls.remove(utteranceId);
        }
        if (call != null) {
            call.resolve();
        }
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("recognition", SpeechRecognizer.isRecognitionAvailable(getContext()));
        ret.put("tts", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String rawText = call.getString("text", "");
        String localeTag = call.getString("locale", "en-US");
        Double rateVal = call.getDouble("rate", 0.9);
        if (rawText == null || rawText.trim().isEmpty()) {
            call.resolve();
            return;
        }

        ensureTtsInitialized(() -> mainHandler.post(() -> {
            if (!ttsReady || tts == null) {
                call.reject("TextToSpeech engine unavailable");
                return;
            }
            Locale target = Locale.forLanguageTag(localeTag != null ? localeTag : "en-US");
            String textToSpeak = rawText;
            int langResult = tts.setLanguage(target);
            if ((langResult == TextToSpeech.LANG_MISSING_DATA || langResult == TextToSpeech.LANG_NOT_SUPPORTED)
                    && localeTag != null && localeTag.toLowerCase(Locale.ROOT).startsWith("sr")) {
                // Fall back to Croatian/Bosnian Latin if Serbian TTS voice is not installed on device
                textToSpeak = transliterateSerbian(rawText);
                int hrRes = tts.setLanguage(Locale.forLanguageTag("hr-HR"));
                if (hrRes == TextToSpeech.LANG_MISSING_DATA || hrRes == TextToSpeech.LANG_NOT_SUPPORTED) {
                    tts.setLanguage(Locale.US);
                }
            }
            float rate = rateVal != null ? Math.max(0.55f, Math.min(1.5f, rateVal.floatValue())) : 0.9f;
            tts.setSpeechRate(rate);

            String utteranceId = UUID.randomUUID().toString();
            synchronized (pendingTtsCalls) {
                pendingTtsCalls.put(utteranceId, call);
            }
            Bundle params = new Bundle();
            params.putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, utteranceId);
            int res = tts.speak(textToSpeak, TextToSpeech.QUEUE_FLUSH, params, utteranceId);
            if (res != TextToSpeech.SUCCESS) {
                resolveTtsCall(utteranceId);
            }
        }));
    }

    @PluginMethod
    public void stopSpeaking(PluginCall call) {
        mainHandler.post(() -> {
            if (tts != null) {
                tts.stop();
            }
            synchronized (pendingTtsCalls) {
                for (PluginCall c : pendingTtsCalls.values()) {
                    c.resolve();
                }
                pendingTtsCalls.clear();
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void startListening(PluginCall call) {
        pendingLocale = call.getString("locale", "en-US");
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "micPermissionCallback");
            return;
        }
        startRecognizerInternal(call);
    }

    @PermissionCallback
    private void micPermissionCallback(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) {
            startRecognizerInternal(call);
        } else {
            JSObject err = new JSObject();
            err.put("error", "permission-denied");
            err.put("fatal", true);
            err.put("message", "Microphone permission denied.");
            notifyListeners("speechError", err);
            call.reject("Microphone permission denied.");
        }
    }

    private void startRecognizerInternal(PluginCall call) {
        mainHandler.post(() -> {
            if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
                JSObject err = new JSObject();
                err.put("error", "unavailable");
                err.put("fatal", true);
                err.put("message", "Android Speech Recognition service is not available on this device.");
                notifyListeners("speechError", err);
                call.reject("Speech recognition unavailable");
                return;
            }
            destroyRecognizer();
            recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
            recognizer.setRecognitionListener(new RecognitionListener() {
                @Override
                public void onReadyForSpeech(Bundle params) {
                    listening = true;
                    JSObject st = new JSObject();
                    st.put("state", "listening");
                    notifyListeners("speechState", st);
                }

                @Override public void onBeginningOfSpeech() {}
                @Override public void onRmsChanged(float rmsdB) {}
                @Override public void onBufferReceived(byte[] buffer) {}

                @Override
                public void onEndOfSpeech() {
                    listening = false;
                }

                @Override
                public void onError(int error) {
                    listening = false;
                    JSObject err = new JSObject();
                    boolean fatal = (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS);
                    err.put("error", String.valueOf(error));
                    err.put("fatal", fatal);
                    err.put("message", fatal ? "Microphone permission denied." : "Speech listener restarting");
                    notifyListeners("speechError", err);
                }

                @Override
                public void onResults(Bundle results) {
                    listening = false;
                    ArrayList<String> matches = results != null
                        ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        : null;
                    if (matches != null && !matches.isEmpty()) {
                        JSArray arr = new JSArray();
                        for (String m : matches) {
                            arr.put(m);
                        }
                        JSObject payload = new JSObject();
                        payload.put("transcripts", arr);
                        payload.put("transcript", matches.get(0));
                        notifyListeners("speechResult", payload);
                    }
                    JSObject st = new JSObject();
                    st.put("state", "ended");
                    notifyListeners("speechState", st);
                }

                @Override public void onPartialResults(Bundle partialResults) {}
                @Override public void onEvent(int eventType, Bundle params) {}
            });

            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, pendingLocale != null ? pendingLocale : "en-US");
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, pendingLocale != null ? pendingLocale : "en-US");
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
            intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1800L);
            intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1500L);

            recognizer.startListening(intent);
            call.resolve();
        });
    }

    @PluginMethod
    public void stopListening(PluginCall call) {
        mainHandler.post(() -> {
            listening = false;
            destroyRecognizer();
            call.resolve();
        });
    }

    private void destroyRecognizer() {
        if (recognizer != null) {
            try {
                recognizer.stopListening();
                recognizer.cancel();
                recognizer.destroy();
            } catch (Exception ignored) {}
            recognizer = null;
        }
    }

    @Override
    protected void handleOnDestroy() {
        mainHandler.post(() -> {
            destroyRecognizer();
            if (tts != null) {
                tts.stop();
                tts.shutdown();
                tts = null;
                ttsReady = false;
            }
        });
        super.handleOnDestroy();
    }
}
