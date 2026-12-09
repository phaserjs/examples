import { W, H, BAR, MUSIC_OFFSET, ACTS, COLORS, FONT, hex, clamp } from './config.js';
import { Post } from './Post.js';
import { CodeLine } from './CodeLine.js';
import { Caption } from './ui.js';
import { Gate } from './acts/Gate.js';
import { createActs } from './acts/index.js';

//  The one Scene of the show. It loads everything, waits at the gate for a click, then runs the acts
//  in order, each for its bars of the soundtrack. The clock is the audio clock, so the picture
//  can't drift from the music, even if frames are dropped.
export class Show extends Phaser.Scene
{
    constructor ()
    {
        super('Show');
    }

    preload ()
    {
        const options = this.game.registry.get('showOptions') || {};

        this.load.setPath(options.path || '');

        //  The loading bar: two rounded rectangles.
        const back = this.add.rectangle(W / 2, H / 2, 520, 14, 0x1b1438).setRounded(7);
        const bar = this.add.rectangle(W / 2 - 260, H / 2, 4, 14, COLORS.cyan).setRounded(7).setOrigin(0, 0.5);

        this.load.on('progress', value => bar.setSize(Math.max(14, 520 * value), 14));
        this.load.once('complete', () => { back.destroy(); bar.destroy(); });

        this.load.font(FONT.display, 'fonts/unbounded-900.woff2', 'woff2');
        this.load.font(FONT.light, 'fonts/unbounded-500.woff2', 'woff2');
        this.load.font(FONT.mono, 'fonts/jetbrains-mono-500.woff2', 'woff2');
        this.load.font(FONT.monoBold, 'fonts/jetbrains-mono-800.woff2', 'woff2');

        this.load.image('logo', [ 'assets/img/logo.webp', 'assets/img/logo-n.webp' ]);
        this.load.image('dude-tools', 'assets/img/dude-tools.webp');
        this.load.image('dude-rocket', 'assets/img/dude-rocket.webp');
        this.load.image('dude-wave', 'assets/img/dude-wave.webp');
        this.load.image('dude-creator', 'assets/img/dude-creator.webp');
        this.load.image('sky', 'assets/img/sky.jpg');
        this.load.image('earth', 'assets/img/earth.jpg');

        //  A texture loaded with a second file has a normal map, and a World3D lights it with that.
        [ 'stone', 'flagstone', 'rock', 'roof', 'wood' ].forEach(key =>
        {
            this.load.image(key, [ 'assets/textures/' + key + '.webp', 'assets/textures/' + key + '-n.webp' ]);
        });

        this.load.image('lava', 'assets/textures/lava.webp');
        this.load.image('smoke', 'assets/particles/smoke-puff.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');

        this.load.audio('music', 'assets/audio/music.mp3');
        this.load.audio('ignite', 'assets/audio/ignite.mp3');
        this.load.audio('key', 'assets/audio/key.mp3');
        this.load.audio('whoosh', 'assets/audio/whoosh.mp3');
        this.load.audio('flyby', 'assets/audio/flyby.mp3');
        this.load.audio('press', 'assets/audio/press.mp3');
    }

    create ()
    {
        const camera = this.cameras.main;

        camera.setBackgroundColor(COLORS.ink);

        this.post = new Post(camera);
        camera.filters.external.add(this.post);

        this.code = new CodeLine(this);
        this.caption = new Caption(this);

        //  The strip along the top, which says this is running, not playing back.
        this.hud = this.add.layer().setDepth(950).setAlpha(0);
        this.hudLeft = this.add.text(96, 46, 'PHASER 4.3.0', { fontFamily: FONT.monoBold, fontSize: 22, color: '#ffffff' }).setOrigin(0, 0.5).setAlpha(0.8);
        this.hudDot = this.add.circle(0, 46, 7, COLORS.pink);
        this.hudRight = this.add.text(W - 96, 46, 'LIVE    60 FPS', { fontFamily: FONT.mono, fontSize: 22, color: '#ffffff' }).setOrigin(1, 0.5).setAlpha(0.8);
        this.hud.add([ this.hudLeft, this.hudDot, this.hudRight ]);

        //  The dot sits in the gap after LIVE, which is the middle of the 6th of the 14 letters.
        this.hudDot.x = this.hudRight.x - this.hudRight.width * (1 - 5.5 / 14);

        this.state = 'gate';
        this.time0 = 0;
        this.now = 0;
        this.bar = 0;
        this.muted = false;
        this.pointer = { x: 0, y: 0 };
        this.lastKey = 0;
        this.fps = 60;

        this.music = this.sound.add('music', { volume: 0.9 });

        this.acts = createActs(this);
        this.acts.forEach(act => act.build());
        this.current = null;

        this.gate = new Gate(this);
        this.gate.begin();

        //  The worlds are drawn behind the gate for a few frames, so nothing is compiled mid-show.
        this.acts.forEach(act => act.warm(true));
        this.time.delayedCall(400, () => this.acts.forEach(act => act.warm(false)));

        this.input.on('pointerdown', () => this.onClick());
        this.input.keyboard.on('keydown-SPACE', () => this.onClick());
        this.input.keyboard.on('keydown-ENTER', () => this.onClick());

        //  For working on the show: ?bar=21 starts it at a bar, and ?mute runs it without sound.
        const params = new URLSearchParams(window.location.search);

        this.muted = params.has('mute');
        this.startBar = parseFloat(params.get('bar')) || 0;

        window.PHASER_SHOWCASE = this;
    }

    onClick ()
    {
        if (this.state === 'gate')
        {
            this.state = 'launching';
            this.gate.launch(() => this.run(this.startBar));
        }
        else if (this.state === 'over')
        {
            this.run(0);
        }
    }

    //  The clock of the show, in seconds. It is the audio clock while the music plays.
    clock ()
    {
        const context = this.sound.context;

        //  It stays the audio clock after the music ends, since that is what the show was started against.
        if (!this.muted && context)
        {
            return context.currentTime - this.time0;
        }

        return performance.now() / 1000 - this.time0;
    }

    //  Starts the show at a bar.
    run (bar = 0)
    {
        const seconds = Math.max(0, MUSIC_OFFSET + bar * BAR);
        const context = this.sound.context;

        if (this.current)
        {
            this.current.finish();
            this.current = null;
        }

        this.gate.finish();
        this.code.clear();
        this.caption.clear();
        this.music.stop();

        this.post.fade = 0;

        if (!this.muted && context)
        {
            this.music.play({ seek: seconds });
            this.time0 = context.currentTime - seconds;
        }
        else
        {
            this.time0 = performance.now() / 1000 - seconds;
        }

        this.state = 'running';
        this.tweens.add({ targets: this.hud, alpha: 1, duration: 600 });
    }

    //  Plays a sound effect, unless the show is muted.
    sfx (key, config)
    {
        if (!this.muted)
        {
            this.sound.play(key, config);
        }
    }

    typeSound ()
    {
        //  At most one key sound every 45 ms, each a little different in pitch.
        if (this.time.now - this.lastKey > 45)
        {
            this.lastKey = this.time.now;
            this.sfx('key', { volume: 0.16, detune: Phaser.Math.Between(-500, 300) });
        }
    }

    update (time, delta)
    {
        const pointer = this.input.activePointer;

        //  Where the pointer is, from -1 to 1, smoothed. The acts lean their cameras by it.
        this.pointer.x += ((pointer.x / W * 2 - 1) - this.pointer.x) * Math.min(1, delta / 300);
        this.pointer.y += ((pointer.y / H * 2 - 1) - this.pointer.y) * Math.min(1, delta / 300);

        this.fps += (this.game.loop.actualFps - this.fps) * 0.05;
        this.post.update(delta);

        if (this.state === 'gate' || this.state === 'launching')
        {
            this.gate.tick(0, delta);
            this.code.update(0, delta);

            return;
        }

        this.now = this.clock();
        this.bar = (this.now - MUSIC_OFFSET) / BAR;

        //  How far through the beat, and a pulse which is 1 on each beat and falls away.
        this.beat = (this.bar * 4) % 1;
        this.pulse = Math.exp(-this.beat * 5);

        const act = this.acts.find(a => this.bar >= a.start && this.bar < a.end) || this.acts[this.acts.length - 1];

        if (act !== this.current)
        {
            if (this.current)
            {
                this.current.finish();
            }

            this.current = act;
            act.begin();
        }

        act.tick(this.bar - act.start, delta);

        this.code.update(this.now, delta, () => this.typeSound());

        this.hudRight.setText('LIVE   ' + String(Math.round(this.fps)).padStart(3) + ' FPS');
        this.hudDot.setAlpha(0.35 + this.pulse * 0.65);

        if (this.state === 'running' && this.bar >= ACTS.over)
        {
            this.state = 'over';
        }
    }
}
