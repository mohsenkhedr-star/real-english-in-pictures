# KALIMA Part 04 pronunciation audio credits


Some dialogues use **Kokoro-82M v1.0** with stable voice assignments. The ONNX model was developed by Hexgrad and rzvzn and supplied under Apache License 2.0. The inference client is available under the MIT licence. [Model card and training credits](https://huggingface.co/hexgrad/Kokoro-82M) · [Inference client](https://github.com/thewh1teagle/kokoro-onnx)

Some dialogues use voices from the **Piper** model collection. The local inference engine generated new readings of KALIMA's dialogue text. The British model uses the University of Edinburgh CSTR VCTK Corpus 0.92, credited to Junichi Yamagishi, Christophe Veaux and Kirsten MacDonald. The American model uses **LibriTTS-R** from OpenSLR. The model cards identify CC BY 4.0 for both datasets. [VCTK source and licence](https://datashare.ed.ac.uk/handle/10283/3443) · [LibriTTS-R source and licence](https://www.openslr.org/141/) · [Voice model collection](https://huggingface.co/rhasspy/piper-voices)

| Model | Voice profiles |
| --- | --- |
| `en_GB-vctk-medium` | `en_GB-vctk-medium:p225`, `en_GB-vctk-medium:p226`, `en_GB-vctk-medium:p227`, `en_GB-vctk-medium:p228` |
| `en_US-libritts_r-medium` | `en_US-libritts_r-medium:1121`, `en_US-libritts_r-medium:3922`, `en_US-libritts_r-medium:5717`, `en_US-libritts_r-medium:8699` |
| `kokoro-v1.0.onnx` | `af_bella`, `af_heart`, `am_fenrir`, `am_michael`, `bf_emma`, `bf_isabella`, `bm_fable`, `bm_george` |
