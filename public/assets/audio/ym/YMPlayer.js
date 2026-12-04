//  Atari ST YM2149 / AY-3-8912 Web Audio Player (YM2!, YM3!, YM3b, YM5!, YM6! + LHA -lh4-/-lh5- decompression)
//  Uses LHA (-lh4-/-lh5-) decoder and YM2149 sound chip emulation derived from Cowbell (github.com/demozoo/cowbell):
//  Copyright (c) 2016 Matt Westcott and individual contributors (BSD-3-Clause).
//  LHA extractor originally by Erland Ranvinge, adapted by Matt Westcott.
//  YM2149 volume table from sc68 by Benjamin Gerard / Hatari.

(function (global)
{
    'use strict';

    const VOLUME_LEVELS_YM = [
        0 / 0x2fffd, 369 / 0x2fffd, 438 / 0x2fffd, 521 / 0x2fffd,
        619 / 0x2fffd, 735 / 0x2fffd, 874 / 0x2fffd, 1039 / 0x2fffd,
        1234 / 0x2fffd, 1467 / 0x2fffd, 1744 / 0x2fffd, 2072 / 0x2fffd,
        2463 / 0x2fffd, 2927 / 0x2fffd, 3479 / 0x2fffd, 4135 / 0x2fffd,
        4914 / 0x2fffd, 5841 / 0x2fffd, 6942 / 0x2fffd, 8250 / 0x2fffd,
        9806 / 0x2fffd, 11654 / 0x2fffd, 13851 / 0x2fffd, 16462 / 0x2fffd,
        19565 / 0x2fffd, 23253 / 0x2fffd, 27636 / 0x2fffd, 32845 / 0x2fffd,
        39037 / 0x2fffd, 46395 / 0x2fffd, 55141 / 0x2fffd, 65535 / 0x2fffd
    ];

    const STEREO_MODES = {
        ABC: [ 0.25, 0.5, 0.75 ],
        ACB: [ 0.25, 0.75, 0.5 ],
        MONO: [ 0.5, 0.5, 0.5 ]
    };

    const SCOPE_LEN = 256;

    //  --- LHA (-lh4- / -lh5-) decompressor ---

    class LhaArrayReader
    {
        constructor (buffer)
        {
            this.buffer = buffer;
            this.offset = 0;
            this.subOffset = 7;
        }

        readBits (bits)
        {
            const bitMasks = [ 1, 2, 4, 8, 16, 32, 64, 128 ];
            let byt = this.buffer[this.offset];
            let result = 0;

            for (let bitIndex = 0; bitIndex < bits; bitIndex++)
            {
                const bit = (byt & bitMasks[this.subOffset]) >> this.subOffset;
                result = (result << 1) | bit;
                this.subOffset--;
                if (this.subOffset < 0)
                {
                    if (this.offset + 1 >= this.buffer.length)
                    {
                        return -1;
                    }
                    byt = this.buffer[++this.offset];
                    this.subOffset = 7;
                }
            }

            return result;
        }

        readUInt8 ()
        {
            if (this.offset >= this.buffer.length)
            {
                return -1;
            }
            return this.buffer[this.offset++];
        }

        readUInt16 ()
        {
            if (this.offset + 2 > this.buffer.length)
            {
                return -1;
            }
            const value = (this.buffer[this.offset] & 0xff) | ((this.buffer[this.offset + 1] << 8) & 0xff00);
            this.offset += 2;
            return value;
        }

        readUInt32 ()
        {
            if (this.offset + 4 > this.buffer.length)
            {
                return -1;
            }
            const value = (this.buffer[this.offset] & 0xff) |
                ((this.buffer[this.offset + 1] << 8) & 0xff00) |
                ((this.buffer[this.offset + 2] << 16) & 0xff0000) |
                ((this.buffer[this.offset + 3] << 24) & 0xff000000);
            this.offset += 4;
            return value >>> 0;
        }

        readString (size)
        {
            if (this.offset + size > this.buffer.length)
            {
                return '';
            }
            let result = '';
            for (let i = 0; i < size; i++)
            {
                result += String.fromCharCode(this.buffer[this.offset++]);
            }
            return result;
        }

        readLength ()
        {
            let length = this.readBits(3);
            if (length === -1)
            {
                return -1;
            }
            if (length === 7)
            {
                while (this.readBits(1) !== 0)
                {
                    length++;
                }
            }
            return length;
        }

        seek (offset, relative)
        {
            if (relative)
            {
                this.offset += offset;
            }
            else
            {
                this.offset = offset;
            }
            this.subOffset = 7;
        }
    }

    class LhaTree
    {
        constructor ()
        {
            this.tree = [];
            this.nextEntry = 0;
            this.allocated = 1;
        }

        setConstant (code)
        {
            this.tree = [ code | LhaTree.LEAF ];
        }

        expand ()
        {
            const endOffset = this.allocated;
            while (this.nextEntry < endOffset)
            {
                this.tree[this.nextEntry] = this.allocated;
                this.allocated += 2;
                this.nextEntry++;
            }
        }

        addCodesWithLength (codeLengths, codeLength)
        {
            let done = true;
            for (let i = 0; i < codeLengths.length; i++)
            {
                if (codeLengths[i] === codeLength)
                {
                    const node = this.nextEntry++;
                    this.tree[node] = i | LhaTree.LEAF;
                }
                else if (codeLengths[i] > codeLength)
                {
                    done = false;
                }
            }
            return done;
        }

        build (codeLengths, size)
        {
            this.tree = new Array(size).fill(LhaTree.LEAF);
            this.nextEntry = 0;
            this.allocated = 1;
            let codeLength = 0;
            do
            {
                this.expand();
                codeLength++;
            }
            while (!this.addCodesWithLength(codeLengths, codeLength));
        }

        readCode (reader)
        {
            let code = this.tree[0];
            while ((code & LhaTree.LEAF) === 0)
            {
                const bit = reader.readBits(1);
                code = this.tree[code + bit];
            }
            return code & ~LhaTree.LEAF;
        }
    }

    LhaTree.LEAF = 1 << 15;

    class LhaRingBuffer
    {
        constructor (size)
        {
            this.data = new Uint8Array(size);
            this.size = size;
            this.offset = 0;
        }

        add (value)
        {
            this.data[this.offset] = value;
            this.offset = (this.offset + 1) % this.size;
        }

        get (offset, length)
        {
            const pos = this.offset + this.size - offset - 1;
            const result = new Uint8Array(length);
            for (let i = 0; i < length; i++)
            {
                const code = this.data[(pos + i) % this.size];
                result[i] = code;
                this.add(code);
            }
            return result;
        }
    }

    function unpackLhaIfNeeded (bytes)
    {
        if (bytes.length < 24)
        {
            return bytes;
        }

        const sig = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
        if (sig.startsWith('YM'))
        {
            return bytes;
        }

        const method = String.fromCharCode(bytes[2], bytes[3], bytes[4], bytes[5], bytes[6]);
        if (method !== '-lh4-' && method !== '-lh5-' && method !== '-lh0-')
        {
            return bytes;
        }

        const r = new LhaArrayReader(bytes);
        const headerSize = r.readUInt8();
        r.readUInt8(); //  checksum
        r.readString(5); //  method
        const packedSize = r.readUInt32();
        const originalSize = r.readUInt32();
        const dataOffset = headerSize + 2;

        if (method === '-lh0-')
        {
            return bytes.subarray(dataOffset, dataOffset + packedSize);
        }

        const ringSize = method === '-lh4-' ? (1 << 13) : (1 << 14);
        const ringBuffer = new LhaRingBuffer(ringSize);
        const offsetTree = new LhaTree();
        const codeTree = new LhaTree();
        const reader = new LhaArrayReader(bytes);
        reader.seek(dataOffset, false);

        const out = new Uint8Array(originalSize);
        let writePos = 0;

        while (writePos < originalSize)
        {
            const blockSize = reader.readBits(16);
            if (blockSize <= 0 || reader.offset >= bytes.length)
            {
                break;
            }

            //  Temp table
            const tempCount = Math.min(reader.readBits(5), 19);
            if (tempCount <= 0)
            {
                offsetTree.setConstant(reader.readBits(5));
            }
            else
            {
                const tempLens = [];
                for (let i = 0; i < tempCount; i++)
                {
                    tempLens.push(reader.readLength());
                    if (i === 2)
                    {
                        let skip = reader.readBits(2);
                        while (skip-- > 0)
                        {
                            tempLens.push(0);
                            i++;
                        }
                    }
                }
                offsetTree.build(tempLens, 19 * 2);
            }

            //  Code table
            const codeCount = Math.min(reader.readBits(9), 510);
            if (codeCount <= 0)
            {
                codeTree.setConstant(reader.readBits(9));
            }
            else
            {
                const codeLens = [];
                for (let i = 0; i < codeCount;)
                {
                    const code = offsetTree.readCode(reader);
                    if (code <= 2)
                    {
                        let skip = 1;
                        if (code === 1)
                        {
                            skip = reader.readBits(4) + 3;
                        }
                        else if (code === 2)
                        {
                            skip = reader.readBits(9) + 20;
                        }
                        while (--skip >= 0)
                        {
                            codeLens.push(0);
                            i++;
                        }
                    }
                    else
                    {
                        codeLens.push(code - 2);
                        i++;
                    }
                }
                codeTree.build(codeLens, 510 * 2);
            }

            //  Offset table
            const offCount = Math.min(reader.readBits(4), 14);
            if (offCount <= 0)
            {
                offsetTree.setConstant(reader.readBits(4));
            }
            else
            {
                const offLens = [];
                for (let i = 0; i < offCount; i++)
                {
                    offLens[i] = reader.readLength();
                }
                offsetTree.build(offLens, 19 * 2);
            }

            //  Decode block
            for (let i = 0; i < blockSize && writePos < originalSize; i++)
            {
                const code = codeTree.readCode(reader);
                if (code < 256)
                {
                    ringBuffer.add(code);
                    out[writePos++] = code;
                }
                else
                {
                    const bits = offsetTree.readCode(reader);
                    let offset = bits;
                    if (bits >= 2)
                    {
                        offset = reader.readBits(bits - 1) + (1 << (bits - 1));
                    }
                    const length = code - 256 + 3;
                    const chunk = ringBuffer.get(offset, length);
                    for (let j = 0; j < chunk.length && writePos < originalSize; j++)
                    {
                        out[writePos++] = chunk[j];
                    }
                }
            }
        }

        return out;
    }

    //  --- YM2149 Sound Chip Emulator ---

    class YM2149Chip
    {
        constructor (frequency, sampleRate, stereoMode)
        {
            this.frequency = frequency;
            this.sampleRate = sampleRate;
            this.cyclesPerSample = frequency / sampleRate;
            this.cyclesPerSampleEnv = (frequency / sampleRate) * 2;
            this.registers = new Uint8Array(14);
            this.channelMute = [ false, false, false ];
            this.scope = new Float32Array(SCOPE_LEN);
            this.scopePos = 0;
            this.levels = [ 0, 0, 0 ];
            this.setStereoMode(stereoMode || 'ABC');
            this.reset();
        }

        setStereoMode (mode)
        {
            const panning = STEREO_MODES[mode] || STEREO_MODES.ABC;
            this.panVolumeAdjust = panning.map(p => [ Math.sqrt(1.0 - p), Math.sqrt(p) ]);
        }

        reset ()
        {
            this.registers.fill(0);
            this.toneAPhase = 0;
            this.toneAPeriod = 8;
            this.toneACounter = 0;

            this.toneBPhase = 0;
            this.toneBPeriod = 8;
            this.toneBCounter = 0;

            this.toneCPhase = 0;
            this.toneCPeriod = 8;
            this.toneCCounter = 0;

            this.noisePhase = 0;
            this.noisePeriod = 16;
            this.noiseCounter = 0;
            this.noiseSeed = 1;

            this.toneAMask = 0;
            this.toneBMask = 0;
            this.toneCMask = 0;
            this.noiseAMask = 0;
            this.noiseBMask = 0;
            this.noiseCMask = 0;

            this.envPeriod = 256;
            this.envCounter = 0;
            this.envRampCounter = 31;
            this.envOnFirstRamp = true;
            this.envAltMask = 0;
            this.envAltPhase = 0;
            this.envHoldMask = 0;
            this.envAttackMask = 0;
            this.envContinueMask = 0;
            this.envValue = 0;
            this.levels = [ 0, 0, 0 ];
            this.scope.fill(0);
            this.scopePos = 0;
        }

        setRegister (reg, val)
        {
            this.registers[reg] = val;

            switch (reg)
            {
                case 0:
                case 1:
                    this.toneAPeriod = (((this.registers[1] & 0x0f) << 8) | this.registers[0]) * 8;
                    if (this.toneAPeriod === 0)
                    {
                        this.toneAPeriod = 8;
                    }
                    break;

                case 2:
                case 3:
                    this.toneBPeriod = (((this.registers[3] & 0x0f) << 8) | this.registers[2]) * 8;
                    if (this.toneBPeriod === 0)
                    {
                        this.toneBPeriod = 8;
                    }
                    break;

                case 4:
                case 5:
                    this.toneCPeriod = (((this.registers[5] & 0x0f) << 8) | this.registers[4]) * 8;
                    if (this.toneCPeriod === 0)
                    {
                        this.toneCPeriod = 8;
                    }
                    break;

                case 6:
                    this.noisePeriod = (val & 0x1f) * 16;
                    if (this.noisePeriod === 0)
                    {
                        this.noisePeriod = 16;
                    }
                    break;

                case 7:
                    this.toneAMask = (val & 0x01) ? 0xff : 0x00;
                    this.toneBMask = (val & 0x02) ? 0xff : 0x00;
                    this.toneCMask = (val & 0x04) ? 0xff : 0x00;
                    this.noiseAMask = (val & 0x08) ? 0xff : 0x00;
                    this.noiseBMask = (val & 0x10) ? 0xff : 0x00;
                    this.noiseCMask = (val & 0x20) ? 0xff : 0x00;
                    break;

                case 11:
                case 12:
                    this.envPeriod = ((this.registers[12] << 8) | this.registers[11]) * 16;
                    if (this.envPeriod === 0)
                    {
                        this.envPeriod = 16;
                    }
                    break;

                case 13:
                    this.envCounter = 0;
                    this.envRampCounter = 32;
                    this.envOnFirstRamp = true;
                    this.envAltPhase = 0x00;
                    this.envHoldMask = (val & 0x01) ? 0x1f : 0x00;
                    this.envAltMask = (val & 0x02) ? 0x1f : 0x00;
                    this.envAttackMask = (val & 0x04) ? 0x1f : 0x00;
                    this.envContinueMask = (val & 0x08) ? 0x1f : 0x00;
                    break;
            }
        }

        generate (outL, outR, offset, count)
        {
            const end = offset + count;
            const regs = this.registers;
            const pan = this.panVolumeAdjust;
            const mute = this.channelMute;
            let peakA = 0;
            let peakB = 0;
            let peakC = 0;

            for (let i = offset; i < end; i++)
            {
                this.toneACounter -= this.cyclesPerSample;
                while (this.toneACounter < 0)
                {
                    this.toneACounter += this.toneAPeriod;
                    this.toneAPhase ^= 0xff;
                }

                this.toneBCounter -= this.cyclesPerSample;
                while (this.toneBCounter < 0)
                {
                    this.toneBCounter += this.toneBPeriod;
                    this.toneBPhase ^= 0xff;
                }

                this.toneCCounter -= this.cyclesPerSample;
                while (this.toneCCounter < 0)
                {
                    this.toneCCounter += this.toneCPeriod;
                    this.toneCPhase ^= 0xff;
                }

                this.noiseCounter -= this.cyclesPerSample;
                while (this.noiseCounter < 0)
                {
                    this.noiseCounter += this.noisePeriod;
                    if ((this.noiseSeed + 1) & 2)
                    {
                        this.noisePhase ^= 0xff;
                    }
                    if (this.noiseSeed & 1)
                    {
                        this.noiseSeed ^= 0x24000;
                    }
                    this.noiseSeed >>= 1;
                }

                this.envCounter -= this.cyclesPerSampleEnv;
                while (this.envCounter < 0)
                {
                    this.envCounter += this.envPeriod;
                    this.envRampCounter--;
                    if (this.envRampCounter < 0)
                    {
                        this.envRampCounter = 31;
                        this.envOnFirstRamp = false;
                        this.envAltPhase ^= 0x1f;
                    }

                    let ev = this.envRampCounter ^ (this.envAltPhase && this.envAltMask);
                    if (!this.envOnFirstRamp)
                    {
                        ev |= this.envHoldMask;
                    }
                    ev ^= this.envAttackMask;
                    if (!this.envOnFirstRamp)
                    {
                        ev &= this.envContinueMask;
                    }
                    this.envValue = ev;
                }

                const idxA = ((regs[8] & 0x10) ? this.envValue : (regs[8] & 0x0f) << 1) & (this.toneAPhase | this.toneAMask) & (this.noisePhase | this.noiseAMask);
                const idxB = ((regs[9] & 0x10) ? this.envValue : (regs[9] & 0x0f) << 1) & (this.toneBPhase | this.toneBMask) & (this.noisePhase | this.noiseBMask);
                const idxC = ((regs[10] & 0x10) ? this.envValue : (regs[10] & 0x0f) << 1) & (this.toneCPhase | this.toneCMask) & (this.noisePhase | this.noiseCMask);

                const levelA = mute[0] ? 0 : VOLUME_LEVELS_YM[idxA];
                const levelB = mute[1] ? 0 : VOLUME_LEVELS_YM[idxB];
                const levelC = mute[2] ? 0 : VOLUME_LEVELS_YM[idxC];

                if (levelA > peakA)
                {
                    peakA = levelA;
                }
                if (levelB > peakB)
                {
                    peakB = levelB;
                }
                if (levelC > peakC)
                {
                    peakC = levelC;
                }

                const sampleL = pan[0][0] * levelA + pan[1][0] * levelB + pan[2][0] * levelC;
                const sampleR = pan[0][1] * levelA + pan[1][1] * levelB + pan[2][1] * levelC;

                outL[i] = sampleL;
                outR[i] = sampleR;

                if ((i & 3) === 0)
                {
                    this.scope[this.scopePos] = (sampleL + sampleR) - 0.35;
                    this.scopePos = (this.scopePos + 1) & (SCOPE_LEN - 1);
                }
            }

            //  Smooth live channel meters (normalised 0..1)
            this.levels[0] = Math.max(this.levels[0] * 0.85, Math.min(1, peakA * 3.0));
            this.levels[1] = Math.max(this.levels[1] * 0.85, Math.min(1, peakB * 3.0));
            this.levels[2] = Math.max(this.levels[2] * 0.85, Math.min(1, peakC * 3.0));
        }
    }

    //  --- YM Player ---

    class YMPlayer
    {
        constructor ()
        {
            this.ctx = null;
            this.masterGain = null;
            this.scriptNode = null;
            this.chip = null;

            this.loaded = false;
            this.playing = false;
            this.paused = false;
            this.muted = false;
            this.volumeValue = 0.55;
            this.stereoMode = 'ABC';

            this.format = '';
            this.title = '';
            this.author = '';
            this.comment = '';
            this.clock = 2000000;
            this.rate = 50;
            this.loopFrame = 0;
            this.totalFrames = 0;
            this.frameSize = 14;
            this.frames = null;

            this.currentFrame = 0;
            this.sampleRate = 44100;
            this.samplesPerFrame = 882;
            this.samplesToNextFrame = 0;

            this.silentL = new Float32Array(2048);
            this.silentR = new Float32Array(2048);
        }

        ensureAudio ()
        {
            if (!this.ctx)
            {
                const AudioCtx = global.AudioContext || global.webkitAudioContext;
                this.ctx = new AudioCtx();
                this.sampleRate = this.ctx.sampleRate;
                this.masterGain = this.ctx.createGain();
                this.masterGain.gain.value = this.muted ? 0 : this.volumeValue;
                this.masterGain.connect(this.ctx.destination);
            }

            if (this.ctx.state === 'suspended')
            {
                this.ctx.resume().catch(() => {});
            }

            if (this.chip && this.chip.sampleRate !== this.ctx.sampleRate)
            {
                this.sampleRate = this.ctx.sampleRate;
                this.samplesPerFrame = this.sampleRate / this.rate;
                this.chip = new YM2149Chip(this.clock, this.sampleRate, this.stereoMode);
            }

            return { ctx: this.ctx, node: this.masterGain };
        }

        isAudioRunning ()
        {
            return Boolean(this.ctx && this.ctx.state === 'running' && this.playing && !this.paused && !this.muted);
        }

        setVolume (v)
        {
            this.volumeValue = Math.max(0, Math.min(1, v));
            if (this.masterGain && this.ctx)
            {
                this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volumeValue, this.ctx.currentTime, 0.015);
            }
        }

        setMuted (m)
        {
            this.muted = Boolean(m);
            if (this.masterGain && this.ctx)
            {
                this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volumeValue, this.ctx.currentTime, 0.015);
            }
        }

        toggleMute ()
        {
            this.setMuted(!this.muted);
            return this.muted;
        }

        toggleChannelMute (idx)
        {
            if (!this.chip || idx < 0 || idx > 2)
            {
                return false;
            }
            this.chip.channelMute[idx] = !this.chip.channelMute[idx];
            return this.chip.channelMute[idx];
        }

        load (arrayBuffer)
        {
            this.stop();

            const rawBytes = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
            const data = unpackLhaIfNeeded(rawBytes);

            if (data.length < 18)
            {
                return false;
            }

            const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
            const id = String.fromCharCode(data[0], data[1], data[2], data[3]);

            this.format = id;
            this.title = '';
            this.author = '';
            this.comment = '';
            this.clock = 2000000;
            this.rate = 50;
            this.loopFrame = 0;

            let dataOffset = 4;
            let interleaved = true;

            if (id === 'YM2!' || id === 'YM3!' || id === 'YM3b')
            {
                this.frameSize = 14;
                const trailing = id === 'YM3b' ? 4 : 0;
                this.totalFrames = Math.floor((data.length - 4 - trailing) / 14);
                if (id === 'YM3b')
                {
                    this.loopFrame = dv.getUint32(data.length - 4, true);
                    if (this.loopFrame >= this.totalFrames)
                    {
                        this.loopFrame = 0;
                    }
                }
            }
            else if (id === 'YM5!' || id === 'YM6!')
            {
                const check = String.fromCharCode(data[4], data[5], data[6], data[7], data[8], data[9], data[10], data[11]);
                if (check !== 'LeOnArD!')
                {
                    return false;
                }

                this.totalFrames = dv.getUint32(12, false);
                const attribs = dv.getUint32(16, false);
                const numDrums = dv.getUint16(20, false);
                this.clock = dv.getUint32(22, false) || 2000000;
                this.rate = dv.getUint16(26, false) || 50;
                this.loopFrame = dv.getUint32(28, false);
                const extraBytes = dv.getUint16(32, false);

                if (this.loopFrame >= this.totalFrames)
                {
                    this.loopFrame = 0;
                }

                interleaved = (attribs & 1) !== 0;

                let pos = 34 + extraBytes;

                //  Skip digidrum sample data if present
                for (let i = 0; i < numDrums; i++)
                {
                    const drumSize = dv.getUint32(pos, false);
                    pos += 4 + drumSize;
                }

                const readZString = () =>
                {
                    let str = '';
                    while (pos < data.length && data[pos] !== 0)
                    {
                        str += String.fromCharCode(data[pos++]);
                    }
                    pos++;
                    return str.trim();
                };

                this.title = readZString();
                this.author = readZString();
                this.comment = readZString();
                this.frameSize = 16;
                dataOffset = pos;
            }
            else
            {
                return false;
            }

            //  Deinterleave into packed 14-byte-per-frame Uint8Array
            const frames = new Uint8Array(this.totalFrames * 14);
            const total = this.totalFrames;

            if (interleaved)
            {
                for (let f = 0; f < total; f++)
                {
                    const dst = f * 14;
                    for (let r = 0; r < 14; r++)
                    {
                        frames[dst + r] = data[dataOffset + r * total + f] || 0;
                    }
                }
            }
            else
            {
                for (let f = 0; f < total; f++)
                {
                    const src = dataOffset + f * this.frameSize;
                    const dst = f * 14;
                    for (let r = 0; r < 14; r++)
                    {
                        frames[dst + r] = data[src + r] || 0;
                    }
                }
            }

            this.frames = frames;
            this.currentFrame = 0;
            this.samplesPerFrame = this.sampleRate / this.rate;
            this.samplesToNextFrame = 0;
            this.chip = new YM2149Chip(this.clock, this.sampleRate, this.stereoMode);
            this.loaded = true;

            return true;
        }

        play ()
        {
            if (!this.loaded)
            {
                return;
            }

            const audio = this.ensureAudio();
            this.samplesPerFrame = this.sampleRate / this.rate;

            if (this.playing && !this.paused)
            {
                return;
            }

            if (this.paused && this.scriptNode)
            {
                this.paused = false;
                this.scriptNode.connect(audio.node);
                return;
            }

            this.playing = true;
            this.paused = false;

            this.scriptNode = audio.ctx.createScriptProcessor(2048, 0, 2);
            this.scriptNode.onaudioprocess = e =>
            {
                this.generateBlock(e.outputBuffer.getChannelData(0), e.outputBuffer.getChannelData(1));
            };
            this.scriptNode.connect(audio.node);
        }

        //  Advances real YM2149 register frames & meters silently while AudioContext is still locked
        stepSilent (deltaMs)
        {
            if (!this.loaded || (this.ctx && this.ctx.state === 'running' && this.playing && !this.paused))
            {
                return;
            }

            const count = Math.min(2048, Math.max(64, Math.round((deltaMs / 1000) * this.sampleRate)));
            this.generateBlock(this.silentL.subarray(0, count), this.silentR.subarray(0, count));
        }

        generateBlock (outL, outR)
        {
            const size = outL.length;
            let generated = 0;

            while (generated < size)
            {
                if (this.samplesToNextFrame <= 0)
                {
                    if (this.currentFrame >= this.totalFrames)
                    {
                        this.currentFrame = this.loopFrame;
                    }

                    const base = this.currentFrame * 14;
                    for (let r = 0; r < 13; r++)
                    {
                        this.chip.setRegister(r, this.frames[base + r]);
                    }

                    //  In YM format, 0xff means "do not retrigger envelope register 13"
                    const r13 = this.frames[base + 13];
                    if (r13 !== 0xff)
                    {
                        this.chip.setRegister(13, r13);
                    }

                    this.currentFrame++;
                    this.samplesToNextFrame += this.samplesPerFrame;
                }

                const step = Math.min(size - generated, Math.max(1, Math.floor(this.samplesToNextFrame)));
                this.chip.generate(outL, outR, generated, step);
                generated += step;
                this.samplesToNextFrame -= step;
            }
        }

        pause ()
        {
            if (!this.playing || this.paused)
            {
                return;
            }

            this.paused = true;
            if (this.scriptNode)
            {
                try
                {
                    this.scriptNode.disconnect();
                }
                catch (e)
                {
                    //  ignore disconnect errors
                }
            }
        }

        stop ()
        {
            if (this.scriptNode)
            {
                try
                {
                    this.scriptNode.disconnect();
                }
                catch (e)
                {
                    //  ignore disconnect errors
                }
                this.scriptNode.onaudioprocess = null;
                this.scriptNode = null;
            }

            this.playing = false;
            this.paused = false;
            this.currentFrame = 0;
            this.samplesToNextFrame = 0;
            if (this.chip)
            {
                this.chip.reset();
            }
        }

        destroy ()
        {
            this.stop();
            if (this.ctx)
            {
                try
                {
                    this.ctx.close();
                }
                catch (e)
                {
                    //  ignore close errors
                }
                this.ctx = null;
                this.masterGain = null;
            }
        }

        getState ()
        {
            const regs = this.chip ? this.chip.registers : new Uint8Array(14);
            return {
                playing: this.playing && !this.paused,
                audioRunning: this.isAudioRunning(),
                muted: this.muted,
                format: this.format,
                title: this.title,
                author: this.author,
                comment: this.comment,
                clock: this.clock,
                rate: this.rate,
                frame: this.currentFrame,
                totalFrames: this.totalFrames,
                levels: this.chip ? this.chip.levels.slice() : [ 0, 0, 0 ],
                channelMute: this.chip ? this.chip.channelMute.slice() : [ false, false, false ],
                periods: [
                    ((regs[1] & 0x0f) << 8) | regs[0],
                    ((regs[3] & 0x0f) << 8) | regs[2],
                    ((regs[5] & 0x0f) << 8) | regs[4]
                ],
                noiseEnabled: [
                    (regs[7] & 0x08) === 0,
                    (regs[7] & 0x10) === 0,
                    (regs[7] & 0x20) === 0
                ],
                envEnabled: [
                    (regs[8] & 0x10) !== 0,
                    (regs[9] & 0x10) !== 0,
                    (regs[10] & 0x10) !== 0
                ],
                regs: regs,
                scope: this.chip ? this.chip.scope : null,
                scopePos: this.chip ? this.chip.scopePos : 0
            };
        }
    }

    global.YMPlayer = YMPlayer;
})(typeof window !== 'undefined' ? window : globalThis);
