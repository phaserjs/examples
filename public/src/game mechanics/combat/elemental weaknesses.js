class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('orb-fire', 'assets/sprites/orb-red.png');
        this.load.image('orb-water', 'assets/sprites/orb-blue.png');
        this.load.image('orb-grass', 'assets/sprites/orb-green.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 315, 760, 445, 0x0f172a, 0.72).setStrokeStyle(2, 0x334155);

        this.add.text(400, 28, 'Elemental Weaknesses', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Rock-paper-scissors triangle rules: fire > grass > water > fire
        this.elements = {
            fire: { name: 'FIRE', color: 0xef4444, hex: '#f87171', orb: 'orb-fire', flare: 'red', beats: 'grass' },
            water: { name: 'WATER', color: 0x3b82f6, hex: '#60a5fa', orb: 'orb-water', flare: 'blue', beats: 'fire' },
            grass: { name: 'GRASS', color: 0x22c55e, hex: '#4ade80', orb: 'orb-grass', flare: 'green', beats: 'water' }
        };

        this.selectedSpell = 'water';
        this.autoDemo = true;
        this.spells = [];

        //  Left panel: Elemental Advantage Triangle diagram
        this.add.text(155, 118, 'TYPE TRIANGLE', { font: 'bold 16px Arial', fill: '#e2e8f0' }).setOrigin(0.5);
        this.triGfx = this.add.graphics();
        this.drawTriangle();

        //  Right battle stage: 3 elemental monster targets
        const targetDefs = [
            { elem: 'fire', frame: 'magmagolem', x: 390, y: 268, scale: 0.52, tint: null },
            { elem: 'water', frame: 'icegolem', x: 545, y: 268, scale: 0.50, tint: null },
            { elem: 'grass', frame: 'slime', x: 695, y: 274, scale: 0.65, tint: 0x4ade80 }
        ];

        this.targets = targetDefs.map((d) =>
        {
            const el = this.elements[d.elem];
            const card = this.add.rectangle(d.x, 265, 134, 210, 0x1e293b, 0.85)
                .setStrokeStyle(3, el.color)
                .setInteractive({ useHandCursor: true });
            const spr = this.add.image(d.x, d.y, 'monsters', d.frame).setScale(d.scale);
            if (d.tint)
            {
                spr.setTint(d.tint);
            }
            this.add.text(d.x, 178, el.name, { font: 'bold 14px Arial', fill: el.hex }).setOrigin(0.5);
            const hpTxt = this.add.text(d.x, 350, 'HP: 100', { font: 'bold 14px Arial', fill: '#e2e8f0' }).setOrigin(0.5);

            const targetObj = { elem: d.elem, sprite: spr, card, hp: 100, hpTxt, baseTint: d.tint };
            card.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.castSpell(this.selectedSpell, targetObj);
            });
            return targetObj;
        });

        //  Spell selector buttons below targets
        this.spellBtns = {};
        [ 'fire', 'water', 'grass' ].forEach((key, idx) =>
        {
            const el = this.elements[key];
            const bx = 390 + idx * 155;
            const by = 455;
            const bg = this.add.rectangle(bx, by, 138, 44, el.color, 0.9)
                .setStrokeStyle(3, 0xffffff, 0.4)
                .setInteractive({ useHandCursor: true });
            this.add.image(bx - 42, by, el.orb).setScale(1.1);
            this.add.text(bx + 12, by, `[${idx + 1}] ${el.name}`, { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
            bg.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.selectSpell(key);
            });
            this.spellBtns[key] = bg;
        });
        this.selectSpell('water');

        this.resultText = this.add.text(542, 118, 'Select a Spell, then click any Elemental Enemy!', {
            font: 'bold 16px Arial',
            fill: '#facc15'
        }).setOrigin(0.5);

        this.flares = {
            fire: this.add.particles(0, 0, 'flares', {
                frame: 'red',
                lifespan: 460,
                speed: { min: 90, max: 240 },
                scale: { start: 0.52, end: 0 },
                blendMode: 'ADD',
                emitting: false
            }),
            water: this.add.particles(0, 0, 'flares', {
                frame: 'blue',
                lifespan: 460,
                speed: { min: 90, max: 240 },
                scale: { start: 0.52, end: 0 },
                blendMode: 'ADD',
                emitting: false
            }),
            grass: this.add.particles(0, 0, 'flares', {
                frame: 'green',
                lifespan: 460,
                speed: { min: 90, max: 240 },
                scale: { start: 0.52, end: 0 },
                blendMode: 'ADD',
                emitting: false
            })
        };

        this.input.keyboard.on('keydown-ONE', () => { this.autoDemo = false; this.selectSpell('fire'); });
        this.input.keyboard.on('keydown-TWO', () => { this.autoDemo = false; this.selectSpell('water'); });
        this.input.keyboard.on('keydown-THREE', () => { this.autoDemo = false; this.selectSpell('grass'); });

        this.add.text(400, 566, '1/2/3 or Click Spell Button, then Click an Enemy  |  2x Super Effective vs 0.5x Resisted', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  Cast Water -> Fire immediately so 2x SUPER EFFECTIVE! blast shines right at capture time
        this.demoStep = 0;
        this.castSpell('water', this.targets[0]);
        this.time.addEvent({
            delay: 1400,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo) return;
                const pairs = [ [ 'fire', 2 ], [ 'grass', 1 ], [ 'water', 0 ], [ 'fire', 1 ] ];
                const [ spell, tIdx ] = pairs[this.demoStep++ % pairs.length];
                this.selectSpell(spell);
                this.castSpell(spell, this.targets[tIdx]);
            }
        });
    }

    drawTriangle ()
    {
        const pts = {
            fire: { x: 155, y: 195 },
            grass: { x: 230, y: 330 },
            water: { x: 80, y: 330 }
        };
        const g = this.triGfx;
        g.lineStyle(3, 0xfacc15, 0.85);
        const edges = [
            [ pts.fire, pts.grass ],
            [ pts.grass, pts.water ],
            [ pts.water, pts.fire ]
        ];
        edges.forEach(([ a, b ]) =>
        {
            g.lineBetween(a.x, a.y, b.x, b.y);
            //  Draw arrowhead at midpoint showing dominance direction
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            const ang = Phaser.Math.Angle.Between(a.x, a.y, b.x, b.y);
            g.fillStyle(0xfacc15, 1);
            g.fillTriangle(
                mx + Math.cos(ang) * 9, my + Math.sin(ang) * 9,
                mx + Math.cos(ang + 2.4) * 8, my + Math.sin(ang + 2.4) * 8,
                mx + Math.cos(ang - 2.4) * 8, my + Math.sin(ang - 2.4) * 8
            );
        });

        [ 'fire', 'grass', 'water' ].forEach((k) =>
        {
            const el = this.elements[k];
            const p = pts[k];
            this.add.circle(p.x, p.y, 28, el.color, 0.92).setStrokeStyle(3, 0xffffff, 0.85);
            this.add.text(p.x, p.y, el.name, { font: 'bold 12px Arial', fill: '#ffffff' }).setOrigin(0.5);
        });

        this.add.text(155, 392, 'FIRE beats GRASS\nGRASS beats WATER\nWATER beats FIRE', {
            font: 'bold 13px Arial',
            fill: '#cbd5e1',
            align: 'center',
            lineSpacing: 6
        }).setOrigin(0.5);
    }

    selectSpell (key)
    {
        this.selectedSpell = key;
        Object.keys(this.spellBtns).forEach((k) =>
        {
            this.spellBtns[k].setStrokeStyle(k === key ? 4 : 2, k === key ? 0xfacc15 : 0xffffff, k === key ? 1 : 0.35);
            this.spellBtns[k].setScale(k === key ? 1.05 : 1);
        });
    }

    castSpell (spellKey, target)
    {
        const el = this.elements[spellKey];
        const orb = this.add.image(542, 430, el.orb).setScale(1.85);
        this.tweens.add({
            targets: orb,
            x: target.sprite.x,
            y: target.sprite.y,
            duration: 180,
            ease: 'Power2',
            onComplete: () =>
            {
                orb.destroy();
                this.resolveHit(spellKey, target);
            }
        });
    }

    resolveHit (spellKey, target)
    {
        const atk = this.elements[spellKey];
        const def = this.elements[target.elem];
        let mult = 1;
        let msg = 'NEUTRAL (1x)';
        let col = '#e2e8f0';

        if (atk.beats === target.elem)
        {
            mult = 2;
            msg = '2x SUPER EFFECTIVE!';
            col = '#facc15';
        }
        else if (def.beats === spellKey)
        {
            mult = 0.5;
            msg = '0.5x RESISTED';
            col = '#94a3b8';
        }

        const dmg = Math.round(20 * mult);
        target.hp -= dmg;
        if (target.hp <= 0)
        {
            target.hp = 100;
        }
        target.hpTxt.setText(`HP: ${target.hp}`);

        this.resultText.setText(`${atk.name} vs ${def.name} → ${msg} (-${dmg})`).setColor(col);

        this.flares[spellKey].explode(mult === 2 ? 28 : 12, target.sprite.x, target.sprite.y);

        target.sprite.setTint(mult === 2 ? 0xffffff : atk.color).setTintMode(Phaser.TintModes.FILL);
        this.time.delayedCall(150, () =>
        {
            target.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
            if (target.baseTint)
            {
                target.sprite.setTint(target.baseTint);
            }
        });

        const pop = this.add.text(target.sprite.x, target.sprite.y - 62, `${msg}\n-${dmg}`, {
            font: mult === 2 ? 'bold 19px Arial' : 'bold 15px Arial',
            fill: col,
            align: 'center',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: pop.y - 45, alpha: 0, duration: 1200, onComplete: () => pop.destroy() });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
