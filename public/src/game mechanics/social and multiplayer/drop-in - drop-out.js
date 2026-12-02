class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('cavern', 'assets/skies/cavern1.png');
        this.load.image('orb', 'assets/sprites/orb-blue.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'cavern').setTint(0x94a3b8);
        this.add.rectangle(400, 448, 800, 304, 0x0f172a, 0.78);
        this.add.rectangle(400, 298, 800, 4, 0x475569);

        //  Title & Uninterrupted Session Banner
        this.add.text(400, 24, 'Drop-in / Drop-out', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.sessionTxt = this.add.text(400, 54, 'LIVE SESSION: 00:18  •  NO RESTART  •  2/4 PLAYERS', {
            font: 'bold 13px Arial',
            fill: '#4ade80',
            backgroundColor: '#0f172a',
            padding: { x: 10, y: 3 }
        }).setOrigin(0.5);

        //  4 Clickable Drop-in / Drop-out Party Slots
        const defs = [
            { id: 'P1', name: 'WARRIOR', frame: 'hero-warrior', color: 0xfbbf24, hex: '#fbbf24', homeX: 132, homeY: 392, active: true },
            { id: 'P2', name: 'MAGE', frame: 'hero-mage', color: 0x38bdf8, hex: '#38bdf8', homeX: 245, homeY: 444, active: true },
            { id: 'P3', name: 'RANGER', frame: 'hero-ranger', color: 0x4ade80, hex: '#4ade80', homeX: 356, homeY: 392, active: false },
            { id: 'P4', name: 'ROGUE', frame: 'swashbuckler', color: 0xf472b6, hex: '#f472b6', homeX: 198, homeY: 344, active: false }
        ];

        this.slots = defs.map((d, idx) =>
        {
            const sx = 122 + idx * 185;
            const card = this.add.rectangle(sx, 102, 172, 54, 0x0f172a, 0.92)
                .setStrokeStyle(2, d.active ? d.color : 0x475569)
                .setInteractive({ useHandCursor: true });
            const title = this.add.text(sx, 90, `${d.id} ${d.name}`, { font: 'bold 13px Arial', fill: d.hex }).setOrigin(0.5);
            const state = this.add.text(sx, 112, '', { font: 'bold 11px Arial', fill: '#cbd5e1' }).setOrigin(0.5);

            //  Hero sprite + vivid dual-layer drop-in teleport beam
            const beam = this.add.rectangle(d.homeX, 290, 74, 340, d.color, 0.42).setVisible(false);
            const core = this.add.rectangle(d.homeX, 290, 24, 340, 0xffffff, 0.65).setVisible(false);
            const pad = this.add.ellipse(d.homeX, d.homeY + 34, 86, 22, d.color, 0.55).setVisible(false);
            const sprite = this.add.image(d.homeX, d.homeY, 'monsters', d.frame).setScale(0.72).setVisible(d.active);
            const tag = this.add.text(d.homeX, d.homeY - 58, d.id, {
                font: 'bold 12px Arial',
                fill: d.hex,
                backgroundColor: '#0f172a',
                padding: { x: 5, y: 1 }
            }).setOrigin(0.5).setVisible(d.active);

            const slot = { ...d, idx, card, title, state, beam, core, pad, sprite, tag, fireCd: idx * 250 };
            card.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.togglePlayer(slot);
            });
            return slot;
        });

        this.toastTxt = this.add.text(400, 152, 'SESSION RUNNING — PLAYERS JOIN & LEAVE SEAMLESSLY', {
            font: 'bold 15px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'green', 'white' ],
            speed: { min: 50, max: 160 },
            lifespan: 420,
            scale: { start: 0.34, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Continuous live enemies & shots so session never stops
        this.enemies = [];
        this.shots = [];
        this.sessionSec = 18;
        this.spawnTimer = 0;
        this.demoTimer = 0;
        this.autoDemo = true;

        this.spawnEnemy(610, 395);
        this.spawnEnemy(700, 445);
        this.refreshCards();

        //  Trigger P3 dramatic drop-in right before screenshot window so portal beam is vividly visible
        this.time.delayedCall(480, () =>
        {
            if (this.autoDemo && !this.slots[2].active)
            {
                this.togglePlayer(this.slots[2]);
            }
        });

        this.keys = this.input.keyboard.addKeys('ONE,TWO,THREE,FOUR');

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Press 1–4 or Click Any Party Card to Drop Players IN / OUT Live Without Restarting', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    refreshCards ()
    {
        const count = this.slots.filter((s) => s.active).length;
        for (const s of this.slots)
        {
            s.card.setStrokeStyle(s.active ? 2 : 1, s.active ? s.color : 0x475569).setAlpha(s.active ? 1 : 0.65);
            s.state.setText(s.active ? '● IN GAME (CLICK LEAVE)' : '+ PRESS ' + (s.idx + 1) + ' TO JOIN')
                .setColor(s.active ? '#4ade80' : '#94a3b8');
        }
        const secs = String(Math.floor(this.sessionSec)).padStart(2, '0');
        this.sessionTxt.setText(`LIVE SESSION: 00:${secs}  •  NO RESTART  •  ${count}/4 PLAYERS`);
    }

    togglePlayer (slot)
    {
        //  Keep at least 1 player active
        const activeCount = this.slots.filter((s) => s.active).length;
        if (slot.active && activeCount <= 1)
        {
            this.toastTxt.setText('AT LEAST 1 PLAYER MUST STAY IN SESSION!').setColor('#f87171');
            return;
        }

        slot.active = !slot.active;
        slot.beam.setPosition(slot.homeX, 285).setVisible(true).setAlpha(0.55);
        slot.core.setPosition(slot.homeX, 285).setVisible(true).setAlpha(0.7);
        slot.pad.setPosition(slot.homeX, slot.homeY + 34).setVisible(true).setAlpha(0.75);
        this.sparks.explode(22, slot.homeX, slot.homeY);

        if (slot.active)
        {
            slot.sprite.setPosition(slot.homeX, 150).setVisible(true).setAlpha(1);
            slot.tag.setVisible(true);
            this.tweens.add({ targets: slot.sprite, y: slot.homeY, duration: 520, ease: 'Bounce.easeOut' });
            this.tweens.add({ targets: [ slot.beam, slot.core, slot.pad ], alpha: 0, duration: 1100, onComplete: () =>
            {
                slot.beam.setVisible(false);
                slot.core.setVisible(false);
                slot.pad.setVisible(false);
            } });
            this.toastTxt.setText(`▼ ${slot.id} ${slot.name} DROPPED IN! (NO RESTART)`).setColor(slot.hex);
        }
        else
        {
            this.tweens.add({
                targets: slot.sprite,
                y: 140,
                alpha: 0,
                duration: 360,
                onComplete: () => slot.sprite.setVisible(false)
            });
            slot.tag.setVisible(false);
            this.tweens.add({ targets: [ slot.beam, slot.core, slot.pad ], alpha: 0, duration: 600, onComplete: () =>
            {
                slot.beam.setVisible(false);
                slot.core.setVisible(false);
                slot.pad.setVisible(false);
            } });
            this.toastTxt.setText(`▲ ${slot.id} ${slot.name} DROPPED OUT — RUN CONTINUES`).setColor('#94a3b8');
        }
        this.refreshCards();
    }

    spawnEnemy (x, y)
    {
        const frames = [ 'goblin', 'slime', 'hobgoblin' ];
        const e = this.add.image(x, y, 'monsters', Phaser.Utils.Array.GetRandom(frames)).setScale(0.58);
        e.hp = 3;
        e.speed = Phaser.Math.Between(42, 68);
        this.enemies.push(e);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = time / 1000;
        this.sessionSec += dt;
        this.refreshCards();

        const keyArr = [ this.keys.ONE, this.keys.TWO, this.keys.THREE, this.keys.FOUR ];
        keyArr.forEach((k, i) =>
        {
            if (Phaser.Input.Keyboard.JustDown(k))
            {
                this.autoDemo = false;
                this.togglePlayer(this.slots[i]);
            }
        });

        //  Gentle auto-demo drops P3/P4 in and out periodically
        if (this.autoDemo)
        {
            this.demoTimer += delta;
            if (this.demoTimer > 2800)
            {
                this.demoTimer = 0;
                this.togglePlayer(this.slots[Phaser.Math.Between(1, 3)]);
            }
        }

        //  Active heroes bob and auto-fire at incoming enemies
        for (const s of this.slots)
        {
            if (!s.active) continue;
            s.sprite.x = s.homeX + Math.sin(t * 2.1 + s.idx) * 14;
            s.tag.setPosition(s.sprite.x, s.sprite.y - 52);

            s.fireCd += delta;
            if (s.fireCd > 780 && this.enemies.length > 0)
            {
                s.fireCd = 0;
                const b = this.add.image(s.sprite.x + 26, s.sprite.y - 4, 'orb').setScale(0.75).setTint(s.color);
                this.shots.push(b);
            }
        }

        //  Spawn continuous wave of enemies
        this.spawnTimer += delta;
        if (this.spawnTimer > 1400 && this.enemies.length < 5)
        {
            this.spawnTimer = 0;
            this.spawnEnemy(780, Phaser.Math.Between(368, 470));
        }

        for (let i = this.enemies.length - 1; i >= 0; i--)
        {
            const e = this.enemies[i];
            e.x -= e.speed * dt;
            if (e.x < 420) e.x = 760;
        }

        for (let i = this.shots.length - 1; i >= 0; i--)
        {
            const b = this.shots[i];
            b.x += 360 * dt;
            let hit = false;
            for (let j = this.enemies.length - 1; j >= 0; j--)
            {
                const e = this.enemies[j];
                if (Phaser.Math.Distance.Between(b.x, b.y, e.x, e.y) < 34)
                {
                    e.hp--;
                    this.sparks.explode(8, e.x, e.y);
                    if (e.hp <= 0)
                    {
                        e.destroy();
                        this.enemies.splice(j, 1);
                    }
                    hit = true;
                    break;
                }
            }
            if (hit || b.x > 790)
            {
                b.destroy();
                this.shots.splice(i, 1);
            }
        }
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
