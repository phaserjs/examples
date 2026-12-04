//  FlodJS 2.1 Amiga SoundTracker / NoiseTracker / ProTracker Web Audio player
//  Original FlodJS 2.1 (c) 2012 Christian Corti / Neoart Costa Rica (github.com/photonstorm/FlodJS)
//  Adapted for Phaser 4 Demoscene Examples with live per-channel Paula scopes, VU meters, and silent visual stepping.

(function (global)
{
    'use strict';

    const PT_PERIODS = [
        856, 808, 762, 720, 678, 640, 604, 570, 538, 508, 480, 453,
        428, 404, 381, 360, 339, 320, 302, 285, 269, 254, 240, 226,
        214, 202, 190, 180, 170, 160, 151, 143, 135, 127, 120, 113, 0,
        850, 802, 757, 715, 674, 637, 601, 567, 535, 505, 477, 450,
        425, 401, 379, 357, 337, 318, 300, 284, 268, 253, 239, 225,
        213, 201, 189, 179, 169, 159, 150, 142, 134, 126, 119, 113, 0,
        844, 796, 752, 709, 670, 632, 597, 563, 532, 502, 474, 447,
        422, 398, 376, 355, 335, 316, 298, 282, 266, 251, 237, 224,
        211, 199, 188, 177, 167, 158, 149, 141, 133, 125, 118, 112, 0,
        838, 791, 746, 704, 665, 628, 592, 559, 528, 498, 470, 444,
        419, 395, 373, 352, 332, 314, 296, 280, 264, 249, 235, 222,
        209, 198, 187, 176, 166, 157, 148, 140, 132, 125, 118, 111, 0,
        832, 785, 741, 699, 660, 623, 588, 555, 524, 495, 467, 441,
        416, 392, 370, 350, 330, 312, 294, 278, 262, 247, 233, 220,
        208, 196, 185, 175, 165, 156, 147, 139, 131, 124, 117, 110, 0,
        826, 779, 736, 694, 655, 619, 584, 551, 520, 491, 463, 437,
        413, 390, 368, 347, 328, 309, 292, 276, 260, 245, 232, 219,
        206, 195, 184, 174, 164, 155, 146, 138, 130, 123, 116, 109, 0,
        820, 774, 730, 689, 651, 614, 580, 547, 516, 487, 460, 434,
        410, 387, 365, 345, 325, 307, 290, 274, 258, 244, 230, 217,
        205, 193, 183, 172, 163, 154, 145, 137, 129, 122, 115, 109, 0,
        814, 768, 725, 684, 646, 610, 575, 543, 513, 484, 457, 431,
        407, 384, 363, 342, 323, 305, 288, 272, 256, 242, 228, 216,
        204, 192, 181, 171, 161, 152, 144, 136, 128, 121, 114, 108, 0,
        907, 856, 808, 762, 720, 678, 640, 604, 570, 538, 508, 480,
        453, 428, 404, 381, 360, 339, 320, 302, 285, 269, 254, 240,
        226, 214, 202, 190, 180, 170, 160, 151, 143, 135, 127, 120, 0,
        900, 850, 802, 757, 715, 675, 636, 601, 567, 535, 505, 477,
        450, 425, 401, 379, 357, 337, 318, 300, 284, 268, 253, 238,
        225, 212, 200, 189, 179, 169, 159, 150, 142, 134, 126, 119, 0,
        894, 844, 796, 752, 709, 670, 632, 597, 563, 532, 502, 474,
        447, 422, 398, 376, 355, 335, 316, 298, 282, 266, 251, 237,
        223, 211, 199, 188, 177, 167, 158, 149, 141, 133, 125, 118, 0,
        887, 838, 791, 746, 704, 665, 628, 592, 559, 528, 498, 470,
        444, 419, 395, 373, 352, 332, 314, 296, 280, 264, 249, 235,
        222, 209, 198, 187, 176, 166, 157, 148, 140, 132, 125, 118, 0,
        881, 832, 785, 741, 699, 660, 623, 588, 555, 524, 494, 467,
        441, 416, 392, 370, 350, 330, 312, 294, 278, 262, 247, 233,
        220, 208, 196, 185, 175, 165, 156, 147, 139, 131, 123, 117, 0,
        875, 826, 779, 736, 694, 655, 619, 584, 551, 520, 491, 463,
        437, 413, 390, 368, 347, 328, 309, 292, 276, 260, 245, 232,
        219, 206, 195, 184, 174, 164, 155, 146, 138, 130, 123, 116, 0,
        868, 820, 774, 730, 689, 651, 614, 580, 547, 516, 487, 460,
        434, 410, 387, 365, 345, 325, 307, 290, 274, 258, 244, 230,
        217, 205, 193, 183, 172, 163, 154, 145, 137, 129, 122, 115, 0,
        862, 814, 768, 725, 684, 646, 610, 575, 543, 513, 484, 457,
        431, 407, 384, 363, 342, 323, 305, 288, 272, 256, 242, 228,
        216, 204, 192, 181, 171, 161, 152, 144, 136, 128, 121, 114, 0
    ];

    const VIBRATO = [
        0, 24, 49, 74, 97, 120, 141, 161, 180, 197, 212, 224,
        235, 244, 250, 253, 255, 253, 250, 244, 235, 224, 212, 197,
        180, 161, 141, 120, 97, 74, 49, 24
    ];

    const FUNKREP = [ 0, 5, 6, 7, 8, 10, 11, 13, 16, 19, 22, 26, 32, 43, 64, 128 ];

    const SCOPE_LEN = 256;

    class ByteArray
    {
        constructor (buffer)
        {
            this.view = new DataView(buffer);
            this.length = buffer.byteLength;
            this.index = 0;
        }

        set position (v)
        {
            this.index = Math.max(0, Math.min(this.length, v));
        }

        get position ()
        {
            return this.index;
        }

        readByte ()
        {
            return this.view.getInt8(this.index++);
        }

        readUbyte ()
        {
            return this.view.getUint8(this.index++);
        }

        readUshort ()
        {
            const r = this.view.getUint16(this.index, false);
            this.index += 2;
            return r;
        }

        readUint ()
        {
            const r = this.view.getUint32(this.index, false);
            this.index += 4;
            return r;
        }

        readString (len)
        {
            let end = this.index + len;
            if (end > this.length)
            {
                end = this.length;
            }
            let text = '';
            for (let i = this.index; i < end; i++)
            {
                text += String.fromCharCode(this.view.getUint8(i));
            }
            this.index = end;
            return text;
        }
    }

    class AmigaChannel
    {
        constructor (idx)
        {
            //  Authentic Amiga Paula LRRL panning: ch0=L, ch1=R, ch2=R, ch3=L
            this.panning = ((idx + 1) & 2) === 0 ? -1.0 : 1.0;
            this.level = this.panning * 0.65;
            this.mute = 0;
            this.scope = new Float32Array(SCOPE_LEN);
            this.initialize();
        }

        get enabled ()
        {
            return this.audena;
        }

        set enabled (value)
        {
            if (value === this.audena)
            {
                return;
            }
            this.audena = value;
            this.audloc = this.pointer;
            this.audcnt = this.pointer + this.length;
            this.timer = 1.0;
            if (value)
            {
                this.delay += 2;
            }
        }

        set period (value)
        {
            this.audper = value < 0 ? 0 : value > 65535 ? 65535 : value;
        }

        set volume (value)
        {
            this.audvol = value < 0 ? 0 : value > 64 ? 64 : value;
        }

        initialize ()
        {
            this.audena = 0;
            this.audcnt = 0;
            this.audloc = 0;
            this.audper = 50;
            this.audvol = 0;
            this.timer = 0.0;
            this.ldata = 0.0;
            this.rdata = 0.0;
            this.mono = 0.0;
            this.delay = 0;
            this.pointer = 0;
            this.length = 0;
            this.scope.fill(0);
            this.scopePos = 0;
            this.peak = 0;
            this.vu = 0;
            this.vuPeakHold = 0;
            this.vuHoldTimer = 0;
        }
    }

    class AmigaFilter
    {
        constructor ()
        {
            this.active = 0;
            this.forced = -1;
            this.initialize();
        }

        initialize ()
        {
            this.l0 = this.l1 = this.l2 = this.l3 = this.l4 = 0;
            this.r0 = this.r1 = this.r2 = this.r3 = this.r4 = 0;
            this.active = 0;
        }

        isOn ()
        {
            return this.forced === 1 || (this.forced === -1 && this.active > 0);
        }

        process (model, l, r)
        {
            const FL = 0.52133458435322;
            const P0 = 0.4860348337215757;
            const P1 = 0.9314955486749749;
            let d = 1.0 - P0;

            if (model === 0)
            {
                this.l0 = P0 * l + d * this.l0;
                this.r0 = P0 * r + d * this.r0;
                d = 1.0 - P1;
                l = this.l1 = P1 * this.l0 + d * this.l1;
                r = this.r1 = P1 * this.r0 + d * this.r1;
            }

            if (this.isOn())
            {
                d = 1.0 - FL;
                this.l2 = FL * l + d * this.l2;
                this.r2 = FL * r + d * this.r2;
                this.l3 = FL * this.l2 + d * this.l3;
                this.r3 = FL * this.r2 + d * this.r3;
                l = this.l4 = FL * this.l3 + d * this.l4;
                r = this.r4 = FL * this.r3 + d * this.r4;
            }

            if (l > 1.0)
            {
                l = 1.0;
            }
            else if (l < -1.0)
            {
                l = -1.0;
            }

            if (r > 1.0)
            {
                r = 1.0;
            }
            else if (r < -1.0)
            {
                r = -1.0;
            }

            return [ l, r ];
        }
    }

    class PTVoice
    {
        constructor (idx)
        {
            this.index = idx;
            this.channel = null;
            this.sample = null;
        }

        initialize (channel, emptySample)
        {
            this.channel = channel;
            this.sample = emptySample;
            this.sampleIdx = 0;
            this.enabled = 0;
            this.loopCtr = 0;
            this.loopPos = 0;
            this.step = 0;
            this.period = 0;
            this.effect = 0;
            this.param = 0;
            this.volume = 0;
            this.pointer = 0;
            this.length = 0;
            this.loopPtr = 0;
            this.repeat = 0;
            this.finetune = 0;
            this.offset = 0;
            this.portaDir = 0;
            this.portaPeriod = 0;
            this.portaSpeed = 0;
            this.glissando = 0;
            this.tremoloParam = 0;
            this.tremoloPos = 0;
            this.tremoloWave = 0;
            this.vibratoParam = 0;
            this.vibratoPos = 0;
            this.vibratoWave = 0;
            this.funkPos = 0;
            this.funkSpeed = 0;
            this.funkWave = 0;
        }
    }

    class ProTrackerPlayer
    {
        constructor ()
        {
            this.ctx = null;
            this.masterGain = null;
            this.scriptNode = null;

            this.channels = [ new AmigaChannel(0), new AmigaChannel(1), new AmigaChannel(2), new AmigaChannel(3) ];
            this.voices = [ new PTVoice(0), new PTVoice(1), new PTVoice(2), new PTVoice(3) ];
            this.filter = new AmigaFilter();

            this.memory = [];
            this.track = new Uint16Array(128);
            this.patterns = [];
            this.samples = [];

            this.loaded = false;
            this.playing = false;
            this.paused = false;
            this.is31Sample = true;
            this.version = 2;
            this.title = '';
            this.tracker = 'ProTracker 2.1';
            this.songLength = 1;
            this.restartPos = 0;
            this.loopSong = true;

            this.speed = 6;
            this.bpm = 125;
            this.tick = 0;
            this.trackPos = 0;
            this.patternPos = 0;
            this.patternBreak = 0;
            this.patternDelay = 0;
            this.breakPos = 0;
            this.jumpFlag = 0;
            this.vibratoDepth = 7;

            this.sampleRate = 44100;
            this.clock = 3546895 / 44100;
            this.samplesTick = 882;
            this.samplesLeft = 0;
            this.masterScale = 0.0052;

            this.volumeValue = 0.45;
            this.muted = false;
            this.stereoSep = 0.65;

            this.mixL = new Float32Array(2048);
            this.mixR = new Float32Array(2048);
            this.silentL = new Float32Array(2048);
            this.silentR = new Float32Array(2048);

            this.applyStereo();
        }

        ensureAudio ()
        {
            if (!this.ctx)
            {
                const AudioCtx = global.AudioContext || global.webkitAudioContext;
                this.ctx = new AudioCtx();
                this.sampleRate = this.ctx.sampleRate;
                this.clock = 3546895 / this.sampleRate;
                this.samplesTick = ((this.sampleRate * 2.5) / this.bpm) >> 0;

                this.masterGain = this.ctx.createGain();
                this.masterGain.gain.value = this.muted ? 0 : this.volumeValue;
                this.masterGain.connect(this.ctx.destination);
            }

            if (this.ctx.state === 'suspended')
            {
                this.ctx.resume().catch(() => {});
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

        setStereo (sep)
        {
            this.stereoSep = Math.max(0, Math.min(1, sep));
            this.applyStereo();
        }

        applyStereo ()
        {
            for (const ch of this.channels)
            {
                ch.level = this.stereoSep * ch.panning;
            }
        }

        setFilterMode (mode)
        {
            this.filter.forced = mode;
        }

        toggleFilter ()
        {
            this.filter.forced = this.filter.isOn() ? 0 : 1;
            return this.filter.isOn();
        }

        toggleChannelMute (idx)
        {
            const ch = this.channels[idx];
            if (!ch)
            {
                return false;
            }
            ch.mute ^= 1;
            return ch.mute === 1;
        }

        load (buffer)
        {
            this.stop();

            const raw = buffer instanceof ArrayBuffer ? buffer : buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
            const stream = new ByteArray(raw);

            if (stream.length < 1626)
            {
                return false;
            }

            this.memory = [];
            this.samples = new Array(32).fill(null);
            this.patterns = [];

            let tag = '';
            if (stream.length >= 1084)
            {
                stream.position = 1080;
                tag = stream.readString(4);
            }

            this.is31Sample = tag === 'M.K.' || tag === 'M!K!' || tag === 'FLT4' || tag === '4CHN' || tag === 'FEST';
            const numSlots = this.is31Sample ? 31 : 15;

            stream.position = 0;
            this.title = stream.readString(20).replace(/\0.*$/, '').trim();
            this.version = 1;
            let hasProEffects = false;
            let hasFinetune = false;

            let size = 0;
            for (let i = 1; i <= numSlots; i++)
            {
                const name = stream.readString(22).replace(/\0.*$/, '').trim();
                const lenWords = stream.readUshort();
                const ftRaw = stream.readUbyte() & 0x0f;
                const vol = stream.readUbyte();
                const loopRaw = stream.readUshort();
                const repWords = stream.readUshort();

                if (!lenWords)
                {
                    this.samples[i] = null;
                    continue;
                }

                if (ftRaw !== 0)
                {
                    hasFinetune = true;
                }

                const length = lenWords << 1;
                const loop = this.is31Sample ? (loopRaw << 1) : loopRaw;
                const repeat = repWords << 1;

                this.samples[i] = {
                    name,
                    length,
                    realLen: length,
                    loop,
                    repeat,
                    volume: Math.min(64, vol),
                    finetune: ftRaw * 37,
                    pointer: size,
                    loopPtr: 0
                };

                size += length;
            }

            stream.position = this.is31Sample ? 950 : 470;
            this.songLength = Math.max(1, Math.min(128, stream.readUbyte() || 1));
            const restartRaw = stream.readUbyte();
            this.restartPos = restartRaw < this.songLength ? restartRaw : 0;

            let higher = 0;
            for (let i = 0; i < 128; i++)
            {
                const v = stream.readUbyte() << 8;
                this.track[i] = v;
                if (v > higher)
                {
                    higher = v;
                }
            }

            stream.position = this.is31Sample ? 1084 : 600;
            const totalRows = higher + 256;
            this.patterns = new Array(totalRows);

            for (let i = 0; i < totalRows; i++)
            {
                const value = stream.readUint();
                let smp = ((value >>> 24) & 0xf0) | ((value >>> 12) & 0x0f);
                const note = (value >>> 16) & 0x0fff;
                const effect = (value >>> 8) & 0x0f;
                const param = value & 0xff;

                if (smp > numSlots || !this.samples[smp])
                {
                    smp = 0;
                }

                this.patterns[i] = { step: value, note, sample: smp, effect, param };

                if (effect === 15 && param > 31)
                {
                    this.version = 2;
                    hasProEffects = true;
                }
                if (effect === 8 || effect === 9 || (effect === 14 && (param >> 4) > 0))
                {
                    this.version = 3;
                    hasProEffects = true;
                }
            }

            const start = this.memory.length;
            const avail = Math.min(size, stream.length - stream.position);
            for (let i = 0; i < avail; i++)
            {
                this.memory.push(stream.readByte());
            }
            for (let i = avail; i < size; i++)
            {
                this.memory.push(0);
            }

            const silentPtr = this.memory.length;
            this.memory.push(0, 0, 0, 0);

            for (let i = 1; i <= numSlots; i++)
            {
                const sample = this.samples[i];
                if (!sample)
                {
                    continue;
                }

                if (sample.loop > 0 || sample.repeat > 4)
                {
                    sample.loopPtr = start + sample.pointer + sample.loop;
                    sample.length = Math.min(sample.realLen, sample.loop + sample.repeat);
                    if (sample.repeat < 2)
                    {
                        sample.repeat = 2;
                    }
                }
                else
                {
                    sample.loopPtr = silentPtr;
                    sample.repeat = 2;
                }

                if (sample.loopPtr === silentPtr)
                {
                    this.memory[start + sample.pointer] = 0;
                    this.memory[start + sample.pointer + 1] = 0;
                }
            }

            this.samples[0] = {
                name: '',
                length: 2,
                realLen: 2,
                loop: 0,
                repeat: 2,
                volume: 0,
                finetune: 0,
                pointer: silentPtr,
                loopPtr: silentPtr
            };

            this.tracker = !this.is31Sample
                ? 'Ultimate SoundTracker'
                : hasProEffects || hasFinetune
                    ? 'ProTracker 2.1'
                    : 'NoiseTracker 2.0';

            this.loaded = true;
            this.initializePlayback();

            return true;
        }

        initializePlayback ()
        {
            this.bpm = 125;
            this.speed = 6;
            this.tick = 0;
            this.trackPos = 0;
            this.patternPos = 0;
            this.patternBreak = 0;
            this.patternDelay = 0;
            this.breakPos = 0;
            this.jumpFlag = 0;
            this.vibratoDepth = this.version < 2 ? 6 : 7;
            this.samplesLeft = 0;
            this.samplesTick = ((this.sampleRate * 2.5) / this.bpm) >> 0;
            this.filter.initialize();

            const empty = this.samples[0];
            for (let i = 0; i < 4; i++)
            {
                this.channels[i].initialize();
                this.voices[i].initialize(this.channels[i], empty);
            }
        }

        play ()
        {
            if (!this.loaded)
            {
                return;
            }

            const audio = this.ensureAudio();
            this.sampleRate = audio.ctx.sampleRate;
            this.clock = 3546895 / this.sampleRate;
            this.samplesTick = ((this.sampleRate * 2.5) / this.bpm) >> 0;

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
                this.mixBlock(e.outputBuffer.getChannelData(0), e.outputBuffer.getChannelData(1));
            };
            this.scriptNode.connect(audio.node);
        }

        //  Advances real Paula scopes & VU meters silently while AudioContext is still locked
        stepSilent (deltaMs)
        {
            if (!this.loaded || (this.ctx && this.ctx.state === 'running' && this.playing && !this.paused))
            {
                return;
            }

            const count = Math.min(2048, Math.max(64, Math.round((deltaMs / 1000) * this.sampleRate)));
            this.mixBlock(this.silentL.subarray(0, count), this.silentR.subarray(0, count));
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

            if (this.loaded)
            {
                this.initializePlayback();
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
            const pat = this.loaded ? (this.track[this.trackPos] >> 8) : 0;

            return {
                playing: this.playing && !this.paused,
                audioRunning: this.isAudioRunning(),
                muted: this.muted,
                title: this.title,
                tracker: this.tracker,
                trackPos: this.trackPos,
                songLength: this.songLength,
                pattern: pat,
                row: this.patternPos >> 2,
                speed: this.speed,
                bpm: this.bpm,
                filterOn: this.filter.isOn(),
                channels: this.channels.map((ch, i) => ({
                    muted: ch.mute === 1,
                    volume: ch.audvol,
                    period: ch.audper,
                    sampleIdx: this.voices[i].sampleIdx,
                    peak: ch.peak,
                    vu: ch.vu,
                    vuPeakHold: ch.vuPeakHold,
                    scope: ch.scope,
                    scopePos: ch.scopePos
                }))
            };
        }

        mixBlock (outL, outR)
        {
            const size = outL.length;
            const mixL = this.mixL;
            const mixR = this.mixR;
            mixL.fill(0, 0, size);
            mixR.fill(0, 0, size);

            const local = this.memory;
            let mixed = 0;
            let mixPos = 0;

            for (let c = 0; c < 4; c++)
            {
                const ch = this.channels[c];
                ch.peak *= 0.80;
                ch.vu = Math.max(0, ch.vu - 0.055);
                if (ch.vuHoldTimer > 0)
                {
                    ch.vuHoldTimer--;
                }
                else
                {
                    ch.vuPeakHold = Math.max(0, ch.vuPeakHold - 0.035);
                }
            }

            while (mixed < size)
            {
                if (this.samplesLeft <= 0)
                {
                    this.processTick();
                    this.samplesLeft = this.samplesTick;
                }

                let toMix = this.samplesLeft;
                if (mixed + toMix > size)
                {
                    toMix = size - mixed;
                }

                const mixLen = mixPos + toMix;

                for (let c = 0; c < 4; c++)
                {
                    const chan = this.channels[c];
                    if (chan.audena && chan.audper > 60)
                    {
                        const speed = chan.audper / this.clock;
                        const volScale = chan.audvol * this.masterScale;
                        const lvol = volScale * (1.0 - chan.level);
                        const rvol = volScale * (1.0 + chan.level);

                        for (let i = mixPos; i < mixLen; i++)
                        {
                            if (chan.delay > 0)
                            {
                                chan.delay--;
                            }
                            else if (--chan.timer < 1.0)
                            {
                                if (!chan.mute)
                                {
                                    const raw = (local[chan.audloc] || 0) * 0.0078125;
                                    chan.ldata = raw * lvol;
                                    chan.rdata = raw * rvol;
                                    chan.mono = raw * (chan.audvol / 64);
                                }
                                else
                                {
                                    chan.ldata = 0;
                                    chan.rdata = 0;
                                    chan.mono = 0;
                                }

                                chan.audloc++;
                                chan.timer += speed;

                                if (chan.audloc >= chan.audcnt)
                                {
                                    chan.audloc = chan.pointer;
                                    chan.audcnt = chan.pointer + chan.length;
                                }
                            }

                            mixL[i] += chan.ldata;
                            mixR[i] += chan.rdata;

                            if ((i & 3) === 0)
                            {
                                chan.scope[chan.scopePos] = chan.mono;
                                chan.scopePos = (chan.scopePos + 1) & (SCOPE_LEN - 1);

                                const abs = Math.abs(chan.mono);
                                if (abs > chan.peak)
                                {
                                    chan.peak = abs;
                                }

                                const boosted = Math.min(1, abs * 1.45);
                                if (boosted > chan.vu)
                                {
                                    chan.vu = boosted;
                                }

                                if (chan.vu >= chan.vuPeakHold)
                                {
                                    chan.vuPeakHold = chan.vu;
                                    chan.vuHoldTimer = 10;
                                }
                            }
                        }
                    }
                    else
                    {
                        chan.ldata = 0;
                        chan.rdata = 0;
                        chan.mono = 0;
                        for (let i = mixPos; i < mixLen; i++)
                        {
                            if ((i & 3) === 0)
                            {
                                chan.scope[chan.scopePos] = 0;
                                chan.scopePos = (chan.scopePos + 1) & (SCOPE_LEN - 1);
                            }
                        }
                    }
                }

                mixPos = mixLen;
                mixed += toMix;
                this.samplesLeft -= toMix;
            }

            for (let i = 0; i < size; i++)
            {
                const pair = this.filter.process(1, mixL[i], mixR[i]);
                outL[i] = pair[0];
                outR[i] = pair[1];
            }
        }

        processTick ()
        {
            if (!this.tick)
            {
                if (this.patternDelay)
                {
                    this.processEffects();
                }
                else
                {
                    const pattern = this.track[this.trackPos] + this.patternPos;

                    for (let c = 0; c < 4; c++)
                    {
                        const voice = this.voices[c];
                        const chan = voice.channel;
                        voice.enabled = 0;

                        if (!voice.step)
                        {
                            chan.period = voice.period;
                        }

                        const row = this.patterns[pattern + c];
                        if (!row)
                        {
                            continue;
                        }

                        voice.step = row.step;
                        voice.effect = row.effect;
                        voice.param = row.param;

                        if (row.sample)
                        {
                            const sample = this.samples[row.sample] || this.samples[0];
                            voice.sample = sample;
                            voice.sampleIdx = row.sample;
                            voice.pointer = sample.pointer;
                            voice.length = sample.length;
                            voice.loopPtr = voice.funkWave = sample.loopPtr;
                            voice.repeat = sample.repeat;
                            voice.finetune = sample.finetune;
                            chan.volume = voice.volume = sample.volume;
                        }

                        if (!row.note)
                        {
                            this.moreEffects(voice);
                            continue;
                        }

                        if ((voice.step & 0x0ff0) === 0x0e50)
                        {
                            voice.finetune = (voice.param & 0x0f) * 37;
                        }
                        else if (voice.effect === 3 || voice.effect === 5)
                        {
                            if (row.note === voice.period)
                            {
                                voice.portaPeriod = 0;
                            }
                            else
                            {
                                let i = voice.finetune;
                                const end = i + 37;
                                for (; i < end; i++)
                                {
                                    if (row.note >= PT_PERIODS[i])
                                    {
                                        break;
                                    }
                                }
                                if (i === end)
                                {
                                    i--;
                                }
                                if (i > 0 && (((voice.finetune / 37) >> 0) & 8))
                                {
                                    i--;
                                }
                                voice.portaPeriod = PT_PERIODS[i];
                                voice.portaDir = voice.period > voice.portaPeriod ? 1 : 0;
                            }
                            this.moreEffects(voice);
                            continue;
                        }
                        else if (voice.effect === 9)
                        {
                            this.moreEffects(voice);
                        }

                        let idx = 0;
                        for (; idx < 37; idx++)
                        {
                            if (row.note >= PT_PERIODS[idx])
                            {
                                break;
                            }
                        }

                        voice.period = PT_PERIODS[voice.finetune + Math.min(35, idx)] || row.note;

                        if ((voice.step & 0x0ff0) === 0x0ed0)
                        {
                            if (voice.funkSpeed)
                            {
                                this.updateFunk(voice);
                            }
                            this.extended(voice);
                            continue;
                        }

                        if (voice.vibratoWave < 4)
                        {
                            voice.vibratoPos = 0;
                        }
                        if (voice.tremoloWave < 4)
                        {
                            voice.tremoloPos = 0;
                        }

                        chan.enabled = 0;
                        chan.pointer = voice.pointer;
                        chan.length = voice.length;
                        chan.period = voice.period;

                        voice.enabled = 1;

                        if (!chan.mute)
                        {
                            const kick = Math.min(1, (chan.audvol / 64) * 0.95);
                            if (kick > chan.vu)
                            {
                                chan.vu = kick;
                            }
                            if (chan.vu >= chan.vuPeakHold)
                            {
                                chan.vuPeakHold = chan.vu;
                                chan.vuHoldTimer = 10;
                            }
                        }

                        this.moreEffects(voice);
                    }

                    for (let c = 0; c < 4; c++)
                    {
                        const voice = this.voices[c];
                        const chan = voice.channel;
                        if (voice.enabled)
                        {
                            chan.enabled = 1;
                        }
                        chan.pointer = voice.loopPtr;
                        chan.length = voice.repeat;
                    }
                }
            }
            else
            {
                this.processEffects();
            }

            if (++this.tick >= this.speed)
            {
                this.tick = 0;
                this.patternPos += 4;

                if (this.patternDelay)
                {
                    if (--this.patternDelay)
                    {
                        this.patternPos -= 4;
                    }
                }

                if (this.patternBreak)
                {
                    this.patternBreak = 0;
                    this.patternPos = this.breakPos;
                    this.breakPos = 0;
                }

                if (this.patternPos >= 256 || this.jumpFlag)
                {
                    this.patternPos = this.breakPos;
                    this.breakPos = 0;
                    this.jumpFlag = 0;

                    if (++this.trackPos >= this.songLength)
                    {
                        this.trackPos = this.loopSong ? this.restartPos : 0;
                    }
                }
            }
        }

        processEffects ()
        {
            for (let c = 0; c < 4; c++)
            {
                const voice = this.voices[c];
                const chan = voice.channel;

                if (voice.funkSpeed)
                {
                    this.updateFunk(voice);
                }

                if ((voice.step & 0x0fff) === 0)
                {
                    chan.period = voice.period;
                    continue;
                }

                let slide = false;

                switch (voice.effect)
                {
                    case 0:
                    {
                        const phase = this.tick % 3;
                        if (!phase)
                        {
                            chan.period = voice.period;
                        }
                        else
                        {
                            const semi = phase === 1 ? (voice.param >> 4) : (voice.param & 0x0f);
                            const start = voice.finetune;
                            const end = start + 37;
                            for (let i = start; i < end; i++)
                            {
                                if (voice.period >= PT_PERIODS[i])
                                {
                                    chan.period = PT_PERIODS[Math.min(start + 35, i + semi)] || voice.period;
                                    break;
                                }
                            }
                        }
                        break;
                    }

                    case 1:
                        voice.period = Math.max(113, voice.period - voice.param);
                        chan.period = voice.period;
                        break;

                    case 2:
                        voice.period = Math.min(856, voice.period + voice.param);
                        chan.period = voice.period;
                        break;

                    case 3:
                    case 5:
                    {
                        if (voice.effect === 5)
                        {
                            slide = true;
                        }
                        else if (voice.param)
                        {
                            voice.portaSpeed = voice.param;
                            voice.param = 0;
                        }

                        if (voice.portaPeriod)
                        {
                            if (voice.portaDir)
                            {
                                voice.period -= voice.portaSpeed;
                                if (voice.period <= voice.portaPeriod)
                                {
                                    voice.period = voice.portaPeriod;
                                    voice.portaPeriod = 0;
                                }
                            }
                            else
                            {
                                voice.period += voice.portaSpeed;
                                if (voice.period >= voice.portaPeriod)
                                {
                                    voice.period = voice.portaPeriod;
                                    voice.portaPeriod = 0;
                                }
                            }

                            if (voice.glissando)
                            {
                                let i = voice.finetune;
                                const end = i + 37;
                                for (; i < end; i++)
                                {
                                    if (voice.period >= PT_PERIODS[i])
                                    {
                                        break;
                                    }
                                }
                                if (i === end)
                                {
                                    i--;
                                }
                                chan.period = PT_PERIODS[i];
                            }
                            else
                            {
                                chan.period = voice.period;
                            }
                        }
                        break;
                    }

                    case 4:
                    case 6:
                    {
                        if (voice.effect === 6)
                        {
                            slide = true;
                        }
                        else if (voice.param)
                        {
                            const depth = voice.param & 0x0f;
                            if (depth)
                            {
                                voice.vibratoParam = (voice.vibratoParam & 0xf0) | depth;
                            }
                            const rate = voice.param & 0xf0;
                            if (rate)
                            {
                                voice.vibratoParam = (voice.vibratoParam & 0x0f) | rate;
                            }
                        }

                        let pos = (voice.vibratoPos >> 2) & 31;
                        const wave = voice.vibratoWave & 3;
                        let val;

                        if (wave)
                        {
                            val = 255;
                            pos <<= 3;
                            if (wave === 1)
                            {
                                val = voice.vibratoPos > 127 ? 255 - pos : pos;
                            }
                        }
                        else
                        {
                            val = VIBRATO[pos];
                        }

                        val = ((voice.vibratoParam & 0x0f) * val) >> this.vibratoDepth;
                        chan.period = voice.vibratoPos > 127 ? voice.period - val : voice.period + val;
                        voice.vibratoPos = (voice.vibratoPos + ((voice.vibratoParam >> 2) & 60)) & 255;
                        break;
                    }

                    case 7:
                    {
                        chan.period = voice.period;
                        if (voice.param)
                        {
                            const depth = voice.param & 0x0f;
                            if (depth)
                            {
                                voice.tremoloParam = (voice.tremoloParam & 0xf0) | depth;
                            }
                            const rate = voice.param & 0xf0;
                            if (rate)
                            {
                                voice.tremoloParam = (voice.tremoloParam & 0x0f) | rate;
                            }
                        }

                        let pos = (voice.tremoloPos >> 2) & 31;
                        const wave = voice.tremoloWave & 3;
                        let val;

                        if (wave)
                        {
                            val = 255;
                            pos <<= 3;
                            if (wave === 1)
                            {
                                val = voice.tremoloPos > 127 ? 255 - pos : pos;
                            }
                        }
                        else
                        {
                            val = VIBRATO[pos];
                        }

                        val = ((voice.tremoloParam & 0x0f) * val) >> 6;
                        chan.volume = voice.tremoloPos > 127 ? voice.volume - val : voice.volume + val;
                        voice.tremoloPos = (voice.tremoloPos + ((voice.tremoloParam >> 2) & 60)) & 255;
                        break;
                    }

                    case 10:
                        slide = true;
                        break;

                    case 14:
                        this.extended(voice);
                        break;
                }

                if (slide)
                {
                    const up = voice.param >> 4;
                    if (up)
                    {
                        voice.volume += up;
                    }
                    else
                    {
                        voice.volume -= voice.param & 0x0f;
                    }
                    voice.volume = Math.max(0, Math.min(64, voice.volume));
                    chan.volume = voice.volume;
                }
            }
        }

        moreEffects (voice)
        {
            const chan = voice.channel;
            if (voice.funkSpeed)
            {
                this.updateFunk(voice);
            }

            switch (voice.effect)
            {
                case 9:
                {
                    if (voice.param)
                    {
                        voice.offset = voice.param;
                    }
                    const off = voice.offset << 8;
                    if (off >= voice.length)
                    {
                        voice.length = 2;
                    }
                    else
                    {
                        voice.pointer += off;
                        voice.length -= off;
                    }
                    break;
                }

                case 11:
                    this.trackPos = Math.max(0, Math.min(this.songLength - 1, voice.param)) - 1;
                    this.breakPos = 0;
                    this.jumpFlag = 1;
                    break;

                case 12:
                    voice.volume = Math.min(64, voice.param);
                    chan.volume = voice.volume;
                    break;

                case 13:
                {
                    const row = ((voice.param >> 4) * 10) + (voice.param & 0x0f);
                    this.breakPos = row > 63 ? 0 : row << 2;
                    this.jumpFlag = 1;
                    break;
                }

                case 14:
                    this.extended(voice);
                    break;

                case 15:
                    if (!voice.param)
                    {
                        return;
                    }
                    if (voice.param < 32)
                    {
                        this.speed = voice.param;
                    }
                    else
                    {
                        this.bpm = voice.param;
                        this.samplesTick = ((this.sampleRate * 2.5) / this.bpm) >> 0;
                    }
                    this.tick = 0;
                    break;
            }
        }

        extended (voice)
        {
            const chan = voice.channel;
            const effect = voice.param >> 4;
            const param = voice.param & 0x0f;

            switch (effect)
            {
                case 0:
                    this.filter.active = param === 0 ? 1 : 0;
                    break;

                case 1:
                    if (this.tick)
                    {
                        return;
                    }
                    voice.period = Math.max(113, voice.period - param);
                    chan.period = voice.period;
                    break;

                case 2:
                    if (this.tick)
                    {
                        return;
                    }
                    voice.period = Math.min(856, voice.period + param);
                    chan.period = voice.period;
                    break;

                case 3:
                    voice.glissando = param;
                    break;

                case 4:
                    voice.vibratoWave = param;
                    break;

                case 5:
                    voice.finetune = param * 37;
                    break;

                case 6:
                    if (this.tick)
                    {
                        return;
                    }
                    if (param)
                    {
                        if (voice.loopCtr)
                        {
                            voice.loopCtr--;
                        }
                        else
                        {
                            voice.loopCtr = param;
                        }
                        if (voice.loopCtr)
                        {
                            this.breakPos = voice.loopPos << 2;
                            this.patternBreak = 1;
                        }
                    }
                    else
                    {
                        voice.loopPos = this.patternPos >> 2;
                    }
                    break;

                case 7:
                    voice.tremoloWave = param;
                    break;

                case 9:
                    if (!this.tick || !param || !voice.period)
                    {
                        return;
                    }
                    if (this.tick % param)
                    {
                        return;
                    }
                    chan.enabled = 0;
                    chan.pointer = voice.pointer;
                    chan.length = voice.length;
                    chan.delay = 30;
                    chan.enabled = 1;
                    chan.pointer = voice.loopPtr;
                    chan.length = voice.repeat;
                    chan.period = voice.period;
                    break;

                case 10:
                    if (this.tick)
                    {
                        return;
                    }
                    voice.volume = Math.min(64, voice.volume + param);
                    chan.volume = voice.volume;
                    break;

                case 11:
                    if (this.tick)
                    {
                        return;
                    }
                    voice.volume = Math.max(0, voice.volume - param);
                    chan.volume = voice.volume;
                    break;

                case 12:
                    if (this.tick === param)
                    {
                        chan.volume = voice.volume = 0;
                    }
                    break;

                case 13:
                    if (this.tick !== param || !voice.period)
                    {
                        return;
                    }
                    chan.enabled = 0;
                    chan.pointer = voice.pointer;
                    chan.length = voice.length;
                    chan.delay = 30;
                    chan.enabled = 1;
                    chan.pointer = voice.loopPtr;
                    chan.length = voice.repeat;
                    chan.period = voice.period;
                    break;

                case 14:
                    if (this.tick || this.patternDelay)
                    {
                        return;
                    }
                    this.patternDelay = param + 1;
                    break;

                case 15:
                    if (this.tick)
                    {
                        return;
                    }
                    voice.funkSpeed = param;
                    if (param)
                    {
                        this.updateFunk(voice);
                    }
                    break;
            }
        }

        updateFunk (voice)
        {
            const chan = voice.channel;
            voice.funkPos += FUNKREP[voice.funkSpeed];
            if (voice.funkPos < 128)
            {
                return;
            }

            voice.funkPos = 0;

            if (this.version === 1)
            {
                const p1 = voice.pointer + voice.sample.realLen - voice.repeat;
                let p2 = voice.funkWave + voice.repeat;
                if (p2 > p1)
                {
                    p2 = voice.loopPtr;
                    chan.length = voice.repeat;
                }
                chan.pointer = voice.funkWave = p2;
            }
            else
            {
                const p1 = voice.loopPtr + voice.repeat;
                let p2 = voice.funkWave + 1;
                if (p2 >= p1)
                {
                    p2 = voice.loopPtr;
                }
                this.memory[p2] = -this.memory[p2];
            }
        }
    }

    global.ProTrackerPlayer = ProTrackerPlayer;
})(typeof window !== 'undefined' ? window : globalThis);
