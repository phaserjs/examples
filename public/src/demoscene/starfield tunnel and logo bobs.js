//  Starfield Tunnel & Lissajous Sprite Bobs — Phaser 4.3 Sky 3D starfield warp combined with
//  a 48-sprite depth-sorted 3D Lissajous bob ribbon and a classic Amiga sliced wavy logo distorter.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('ball', 'assets/demoscene/ball.png');
        this.load.image('blue-ball', 'assets/demoscene/blue_ball.png');
        this.load.image('green-ball', 'assets/demoscene/green_ball.png');
        this.load.image('star', 'assets/demoscene/star.png');
        this.load.image('knight3', 'assets/fonts/retro/knight3.png');
    }

    create ()
    {
        this.cache.bitmapFont.add('knight3', Phaser.GameObjects.RetroFont.Parse(this, {
            image: 'knight3',
            width: 31,
            height: 25,
            chars: Phaser.GameObjects.RetroFont.TEXT_SET6,
            charsPerRow: 10,
            spacing: { x: 1, y: 1 }
        }));

        //  Phaser 4.3 Sky with 3D starfield tunnel + copper nebula tint
        this.sky = this.add.sky({
            colors: [ 0x020410, 0x080d2a, 0x160b38, 0x040718 ],
            bandHeight: 12
        });

        this.stars = this.sky.addStars({
            is3D: true,
            count: 550,
            speedZ: 0.45,
            size: 4,
            farSize: 1,
            color: 0xffffff,
            farColor: 0x38bdf8,
            farAlpha: 0.35
        });

        //  Bake retro bitmap text onto a DynamicTexture, then slice into vertical strips for a classic Amiga wavy logo
        const logoW = 620;
        const logoH = 60;
        const dt = this.textures.addDynamicTexture('wavyLogoTex', logoW, logoH);
        const tempTxt = this.make.bitmapText({
            x: logoW / 2,
            y: logoH / 2,
            font: 'knight3',
            text: 'PHASER 4 DEMOSCENE',
            add: false
        }).setOrigin(0.5);

        dt.clear();
        dt.draw(tempTxt);
        dt.render();
        tempTxt.destroy();

        const sliceWidth = 4;
        const numSlices = Math.floor(logoW / sliceWidth);
        const logoTex = this.textures.get('wavyLogoTex');
        this.logoSlices = [];

        for (let i = 0; i < numSlices; i++)
        {
            const frameName = `slice_${i}`;
            logoTex.add(frameName, 0, i * sliceWidth, 0, sliceWidth, logoH);
            const strip = this.add.image(90 + i * sliceWidth, 68, 'wavyLogoTex', frameName)
                .setOrigin(0, 0.5)
                .setDepth(500);
            this.logoSlices.push(strip);
        }

        //  48 glowing sprite bobs weaving in 3D Lissajous ribbon formations
        const textures = [ 'blue-ball', 'green-ball', 'ball', 'star' ];
        const neonTints = [ 0x38bdf8, 0xf472b6, 0xfacc15, 0x4ade80, 0xc084fc, 0xfb923c ];
        this.bobs = [];
        this.bobCount = 48;

        for (let i = 0; i < this.bobCount; i++)
        {
            const key = textures[i % textures.length];
            const sprite = this.add.image(400, 320, key)
                .setBlendMode(key === 'star' ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL)
                .setDepth(100 + i);

            //  Keep blue, green, and red balls in their native bright hues; tint additive stars
            if (key === 'star')
            {
                sprite.setTint(neonTints[i % neonTints.length]);
            }

            this.bobs.push({
                sprite,
                index: i,
                baseScale: key === 'ball' ? 0.52 : (key === 'star' ? 1.05 : 0.72)
            });
        }

        //  4 classic Lissajous knot formations (switch with click or 1-4)
        this.modes = [
            { name: 'INFINITY KNOT', fx: 2, fy: 3, fz: 1, rx: 245, ry: 148, rz: 165 },
            { name: 'DOUBLE SPIRAL', fx: 1, fy: 2, fz: 3, rx: 235, ry: 155, rz: 175 },
            { name: 'COSMIC ROSE', fx: 3, fy: 4, fz: 2, rx: 250, ry: 145, rz: 155 },
            { name: 'WARP VORTEX', fx: 4, fy: 1, fz: 2, rx: 260, ry: 138, rz: 185 }
        ];
        this.modeIndex = 0;
        this.modeTimer = 0;
        this.t = 0;

        this.targetOriginX = 0.5;
        this.targetOriginY = 0.55;
        this.warpHeld = false;

        this.modeBadge = this.add.text(400, 118, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#7dd3fc'
        }).setOrigin(0.5).setDepth(600);

        this.add.rectangle(400, 584, 800, 32, 0x020617, 0.85).setDepth(600);
        this.add.text(400, 584, 'MOVE MOUSE: STEER TUNNEL  |  CLICK / 1-4: KNOT MODE  |  HOLD SPACE: WARP', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(601);

        //  Interactive pointer and keyboard hooks
        this.input.on('pointermove', pointer =>
        {
            this.targetOriginX = Phaser.Math.Clamp(pointer.x / 800, 0.15, 0.85);
            this.targetOriginY = Phaser.Math.Clamp(pointer.y / 600, 0.2, 0.85);
        });

        this.input.on('pointerdown', () =>
        {
            this.setMode((this.modeIndex + 1) % this.modes.length);
        });

        const digits = [ 'ONE', 'TWO', 'THREE', 'FOUR' ];
        digits.forEach((keyName, idx) =>
        {
            this.input.keyboard.addKey(keyName).on('down', () => this.setMode(idx));
        });

        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () =>
        {
            this.warpHeld = true;
        });
        spaceKey.on('up', () =>
        {
            this.warpHeld = false;
        });

        this.setMode(0);
    }

    setMode (index)
    {
        this.modeIndex = index;
        this.modeTimer = 0;
        this.modeBadge.setText(`FORMATION ${index + 1}/4: ${this.modes[index].name}`);
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;
        const speedMul = this.warpHeld ? 2.4 : 1.0;

        this.t += dt * speedMul;
        this.modeTimer += dt;

        if (this.modeTimer > 6.0)
        {
            this.setMode((this.modeIndex + 1) % this.modes.length);
        }

        //  Steer the Phaser 4.3 3D starfield tunnel smoothly toward pointer
        this.stars.originX = Phaser.Math.Linear(this.stars.originX, this.targetOriginX, 0.08);
        this.stars.originY = Phaser.Math.Linear(this.stars.originY, this.targetOriginY, 0.08);
        this.stars.speedZ = Phaser.Math.Linear(this.stars.speedZ, this.warpHeld ? 1.85 : 0.45, 0.08);

        //  Ripple each vertical slice of the Amiga copper-wave logo
        for (let i = 0; i < this.logoSlices.length; i++)
        {
            const strip = this.logoSlices[i];
            strip.y = 64 + Math.sin(this.t * 4.2 + i * 0.14) * 14;
            strip.scaleY = 1.0 + Math.cos(this.t * 2.8 + i * 0.08) * 0.22;
        }

        //  Animate all 48 sprite bobs along the 3D Lissajous curve with perspective projection
        const m = this.modes[this.modeIndex];
        const cx = 400 + (this.stars.originX - 0.5) * 140;
        const cy = 338 + (this.stars.originY - 0.55) * 110;
        const fov = 420;
        const camZ = 420;

        for (let i = 0; i < this.bobCount; i++)
        {
            const bob = this.bobs[i];
            const phase = this.t * 1.15 - i * 0.13;

            const x3 = Math.sin(phase * m.fx) * m.rx;
            const y3 = Math.cos(phase * m.fy + 0.4) * m.ry;
            const z3 = Math.sin(phase * m.fz + 1.1) * m.rz;

            const persp = fov / (camZ + z3);
            bob.sprite.x = cx + x3 * persp;
            bob.sprite.y = cy + y3 * persp;
            bob.sprite.setScale(bob.baseScale * persp * 1.1);
            bob.sprite.setDepth(250 - Math.round(z3));
            bob.sprite.setAlpha(Phaser.Math.Clamp(0.45 + persp * 0.5, 0.3, 1));
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    pixelArt: true,
    backgroundColor: '#020410',
    scene: Example
};

const game = new Phaser.Game(config);
