class WhiteNoiseProcessor extends AudioWorkletProcessor {
    process(inputs, outputs) {
        const output = outputs[0];

        for (let channel = 0; channel < output.length; channel++) {
            const samples = output[channel];

            for (let i = 0; i < samples.length; i++) {
                samples[i] = Math.random() * 2 - 1;
            }
        }

        return true;
    }
}
registerProcessor('white-noise', WhiteNoiseProcessor);
