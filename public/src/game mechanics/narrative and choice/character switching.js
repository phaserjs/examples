class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x64748b);

        this.add.text(400, 26, 'Character Switching', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5);

        //  Floor, chasm, and high treasure ledge
        this.add.rectangle(195, 434, 390, 48, 0x334155).setStrokeStyle(2, 0x64748b);
        this.add.rectangle(635, 434, 330, 48, 0x334155).setStrokeStyle(2, 0x64748b);
        this.add.rectangle(430, 444, 82, 28, 0x090d16);
        this.add.rectangle(692, 266, 130, 18, 0x475569).setStrokeStyle(2, 0x94a3b8);

        //  Puzzle obstacles unique to each hero's skill
        this.crate = this.add.image(258, 378, 'crate').setScale(0.95);
        this.add.text(258, 314, 'HEAVY CRATE', { fontFamily: 'monospace', fontSize: '11px', color: '#fb923c' }).setOrigin(0.5);

        this.bridge = this.add.rectangle(430, 418, 92, 16, 0x38bdf8, 0.2).setStrokeStyle(2, 0x38bdf8, 0.6);
        this.bridgeTag = this.add.text(430, 466, 'ARCANE GAP', { fontFamily: 'monospace', fontSize: '11px', color: '#7dd3fc' }).setOrigin(0.5);

        this.star = this.add.image(692, 220, 'star').setScale(0.46);
        this.tweens.add({ targets: this.star, y: 212, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        //  3 Switchable party heroes
        this.party = [
            { name: 'WARRIOR', skill: 'SMASH CRATE', frame: 'hero-warrior', color: 0xf97316, hex: '#fb923c', x: 146, y: 368, scale: 0.66 },
            { name: 'MAGE', skill: 'ARCANE BRIDGE', frame: 'hero-mage', color: 0x38bdf8, hex: '#38bdf8', x: 356, y: 364, scale: 0.66 },
            { name: 'RANGER', skill: 'HIGH LEAP', frame: 'hero-ranger', color: 0x4ade80, hex: '#4ade80', x: 560, y: 366, scale: 0.66 }
        ];

        //  Top 3-slot party switcher bar
        this.tabs = [];
        this.party.forEach((p, i) =>
        {
            const tx = 152 + i * 248;
            const bg = this.add.rectangle(tx, 86, 224, 52, 0x0f172a, 0.94)
                .setStrokeStyle(2, p.color, 0.5).setInteractive({ useHandCursor: true });
            const icon = this.add.image(tx - 82, 86, 'monsters', p.frame).setScale(0.28);
            const title = this.add.text(tx - 52, 75, `[${i + 1}] ${p.name}`, {
                fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: p.hex
            }).setOrigin(0, 0.5);
            const sub = this.add.text(tx - 52, 97, p.skill, {
                fontFamily: 'monospace', fontSize: '11px', color: '#cbd5e1'
            }).setOrigin(0, 0.5);

            bg.on('pointerdown', () => { this.autoDemo = false; this.selectChar(i); });
            this.tabs.push({ bg, icon, title, sub });

            p.sprite = this.add.image(p.x, p.y, 'monsters', p.frame).setScale(p.scale)
                .setInteractive({ useHandCursor: true }).setDepth(5);
            p.sprite.on('pointerdown', () => { this.autoDemo = false; this.selectChar(i); });
        });

        //  Active selection frame & bouncing arrow marker
        this.selectFrame = this.add.rectangle(146, 368, 96, 108, 0xffffff, 0.06).setStrokeStyle(3, 0xf97316).setDepth(4);
        this.selectArrow = this.add.text(146, 294, '▼ ACTIVE', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold',
            color: '#ffffff', backgroundColor: '#0f172a', padding: { x: 6, y: 2 }
        }).setOrigin(0.5).setDepth(10);
        this.tweens.add({ targets: this.selectArrow, y: 284, duration: 480, yoyo: true, repeat: -1 });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'green' ], lifespan: 440, speed: { min: 55, max: 150 },
            scale: { start: 0.38, end: 0 }, blendMode: 'ADD', emitting: false
        }).setDepth(12);

        //  Action bar at bottom
        this.statusText = this.add.text(308, 514, 'WARRIOR active — Press SPACE or click USE ABILITY!', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0.5);

        const useBtn = this.add.rectangle(664, 514, 186, 40, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd).setInteractive({ useHandCursor: true });
        this.add.text(664, 514, 'USE ABILITY [SPACE]', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#ffffff'
        }).setOrigin(0.5);
        useBtn.on('pointerdown', () => { this.autoDemo = false; this.triggerAbility(); });

        this.add.text(400, 568, 'Press 1 / 2 / 3 or TAB (or click a portrait) to switch heroes  |  Left/Right to move  |  SPACE for unique ability', {
            fontFamily: 'Arial', fontSize: '13px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        //  Keyboard controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-ONE', () => { this.autoDemo = false; this.selectChar(0); });
        this.input.keyboard.on('keydown-TWO', () => { this.autoDemo = false; this.selectChar(1); });
        this.input.keyboard.on('keydown-THREE', () => { this.autoDemo = false; this.selectChar(2); });
        this.input.keyboard.on('keydown-TAB', (ev) =>
        {
            ev.preventDefault();
            this.autoDemo = false;
            this.selectChar((this.activeIdx + 1) % 3);
        });
        this.input.keyboard.on('keydown-SPACE', () => { this.autoDemo = false; this.triggerAbility(); });

        this.activeIdx = 0;
        this.autoDemo = true;
        this.selectChar(0);

        //  Auto-demo switches to Mage and conjures the glowing arcane bridge so thumbnail shows switching + skill
        this.time.delayedCall(260, () => this.autoDemo && this.selectChar(1));
        this.time.delayedCall(500, () => this.autoDemo && this.triggerAbility());

        this.time.addEvent({
            delay: 2200,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                this.selectChar((this.activeIdx + 1) % 3);
                this.time.delayedCall(420, () => this.autoDemo && this.triggerAbility());
            }
        });
    }

    selectChar (idx)
    {
        this.activeIdx = idx;
        const p = this.party[idx];
        this.tabs.forEach((t, i) =>
        {
            const on = i === idx;
            t.bg.setFillStyle(on ? 0x1e293b : 0x0f172a, 0.96);
            t.bg.setStrokeStyle(on ? 3.5 : 1.5, this.party[i].color, on ? 1 : 0.45);
        });
        this.party.forEach((member, i) => member.sprite.setAlpha(i === idx ? 1 : 0.72));
        this.selectFrame.setStrokeStyle(3, p.color);
        this.selectArrow.setColor(p.hex);
        this.statusText.setText(`${p.name} SELECTED — Ability: ${p.skill}`).setColor(p.hex);
    }

    triggerAbility ()
    {
        const p = this.party[this.activeIdx];
        if (this.activeIdx === 0)
        {
            //  Warrior smashes heavy crate
            this.tweens.add({ targets: p.sprite, x: p.sprite.x + 28, duration: 120, yoyo: true });
            this.tweens.add({ targets: this.crate, angle: 28, alpha: 0.35, duration: 220, yoyo: true, hold: 900 });
            this.sparks.explode(16, this.crate.x, this.crate.y);
            this.statusText.setText('WARRIOR SMASHES THE HEAVY CRATE!');
        }
        else if (this.activeIdx === 1)
        {
            //  Mage conjures solid arcane bridge over chasm
            this.bridge.setFillStyle(0x38bdf8, 0.92).setStrokeStyle(3, 0xe0f2fe);
            this.bridgeTag.setText('BRIDGE CONJURED!').setColor('#38bdf8');
            this.sparks.explode(18, 430, 418);
            this.statusText.setText('MAGE CONJURES AN ARCANE BRIDGE OVER THE GAP!');
        }
        else
        {
            //  Ranger leaps up to grab the high ledge star
            this.tweens.add({
                targets: p.sprite, x: 670, y: 214, duration: 420, ease: 'Cubic.easeOut',
                yoyo: true, hold: 750,
                onYoyo: () => this.sparks.explode(18, this.star.x, this.star.y)
            });
            this.statusText.setText('RANGER LEAPS TO THE HIGH LEDGE FOR THE STAR!');
        }
    }

    update (time, delta)
    {
        const p = this.party[this.activeIdx];
        const move = (this.cursors.right.isDown ? 1 : 0) - (this.cursors.left.isDown ? 1 : 0);
        if (move !== 0)
        {
            this.autoDemo = false;
            p.sprite.x = Phaser.Math.Clamp(p.sprite.x + move * 220 * (delta / 1000), 64, 736);
            p.sprite.setFlipX(move < 0);
        }

        this.selectFrame.setPosition(p.sprite.x, p.sprite.y);
        this.selectArrow.x = p.sprite.x;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0f172a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
