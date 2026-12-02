class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.image('skull', 'assets/sprites/skull.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 358, 800, 20, 0x334155);
        this.add.rectangle(400, 484, 800, 232, 0x0b101d, 0.92);

        this.add.text(400, 26, 'Moral Choices', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5);

        //  Virtue / Evil alignment axis bar
        this.add.text(130, 74, 'EVIL', { fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#f87171' }).setOrigin(0.5);
        this.add.text(670, 74, 'GOOD', { fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#4ade80' }).setOrigin(0.5);
        this.rankText = this.add.text(400, 74, 'NEUTRAL (0)', {
            fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0.5);

        this.add.rectangle(400, 102, 540, 14, 0x1e293b).setStrokeStyle(2, 0x64748b);
        this.evilBar = this.add.rectangle(400, 102, 0, 10, 0xef4444).setOrigin(1, 0.5);
        this.goodBar = this.add.rectangle(400, 102, 0, 10, 0x4ade80).setOrigin(0, 0.5);
        this.add.rectangle(400, 102, 4, 24, 0xffffff);
        this.needle = this.add.triangle(400, 124, 0, 14, 9, 0, 18, 14, 0xfde047);

        //  World reactions: radiant sanctuary aura vs dark corruption aura
        this.auraGfx = this.add.graphics();
        this.hero = this.add.image(400, 282, 'monsters', 'hero-warrior').setScale(0.84).setDepth(5);
        this.ally = this.add.image(610, 288, 'monsters', 'hero-mage').setScale(0.62).setFlipX(true).setAlpha(0.25);
        this.shadow = this.add.image(190, 288, 'monsters', 'darkreaper').setScale(0.76).setAlpha(0.25);
        this.skulls = [
            this.add.image(330, 242, 'skull').setScale(1.8).setAlpha(0),
            this.add.image(470, 242, 'skull').setScale(1.8).setAlpha(0)
        ];

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow' ], lifespan: 520, speed: { min: 50, max: 145 },
            scale: { start: 0.42, end: 0 }, blendMode: 'ADD', emitting: false
        }).setDepth(10);

        //  Dilemma prompt & Evil / Good choice buttons
        this.dilemmas = [
            { text: 'A wounded traveler drops a pouch of gold coins on the road.', evil: 'POCKET THE GOLD (-35)', good: 'RETURN & HEAL (+35)' },
            { text: 'An ancient shrine offers forbidden power at the village\'s expense.', evil: 'SEIZE THE POWER (-35)', good: 'SEAL THE SHRINE (+35)' },
            { text: 'A captured bandit begs for mercy before the town magistrate.', evil: 'DEMAND EXECUTION (-35)', good: 'GRANT MERCY (+35)' }
        ];
        this.dilemmaIdx = 0;

        this.add.rectangle(400, 412, 700, 46, 0x162033).setStrokeStyle(1.5, 0x475569);
        this.dilemmaText = this.add.text(400, 412, '', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#f8fafc'
        }).setOrigin(0.5);

        const evilBtn = this.add.rectangle(236, 484, 296, 52, 0x7f1d1d)
            .setStrokeStyle(2.5, 0xf87171).setInteractive({ useHandCursor: true });
        this.evilLabel = this.add.text(236, 484, '', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#fecaca'
        }).setOrigin(0.5);

        const goodBtn = this.add.rectangle(564, 484, 296, 52, 0x14532d)
            .setStrokeStyle(2.5, 0x4ade80).setInteractive({ useHandCursor: true });
        this.goodLabel = this.add.text(564, 484, '', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#bbf7d0'
        }).setOrigin(0.5);

        evilBtn.on('pointerdown', () => { this.autoDemo = false; this.choose(-35); });
        goodBtn.on('pointerdown', () => { this.autoDemo = false; this.choose(35); });

        this.add.text(400, 568, 'Click EVIL or GOOD choices to shift alignment and transform the hero\'s aura and world state', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.alignment = 25;
        this.displayAlign = 25;
        this.autoDemo = true;
        this.demoDir = 1;
        this.loadDilemma();

        //  Auto-demo makes a virtuous choice right away so thumbnail deterministically shows PARAGON (+65) halo
        this.choose(40);
        this.time.addEvent({
            delay: 2400,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                if (this.alignment >= 65)
                {
                    this.demoDir = -1;
                }
                else if (this.alignment <= -65)
                {
                    this.demoDir = 1;
                }
                this.choose(this.demoDir * 50);
            }
        });
    }

    loadDilemma ()
    {
        const d = this.dilemmas[this.dilemmaIdx];
        this.dilemmaText.setText(`DILEMMA: ${d.text}`);
        this.evilLabel.setText(d.evil);
        this.goodLabel.setText(d.good);
    }

    choose (delta)
    {
        this.alignment = Phaser.Math.Clamp(this.alignment + delta, -100, 100);
        this.dilemmaIdx = (this.dilemmaIdx + 1) % this.dilemmas.length;
        this.loadDilemma();

        const good = delta > 0;
        this.sparks.updateConfig({ frame: good ? [ 'green', 'yellow' ] : [ 'red' ] });
        this.sparks.explode(18, 400, 276);

        const popup = this.add.text(400, 210, good ? `+${delta} VIRTUE` : `${delta} CORRUPTION`, {
            fontFamily: 'Arial', fontSize: '18px', fontStyle: 'bold',
            color: good ? '#4ade80' : '#f87171', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(12);
        this.tweens.add({ targets: popup, y: 162, alpha: 0, duration: 900, onComplete: () => popup.destroy() });
    }

    update (time)
    {
        this.displayAlign = Phaser.Math.Linear(this.displayAlign, this.alignment, 0.1);
        const norm = this.displayAlign / 100;
        const nx = 400 + norm * 265;
        this.needle.x = nx;

        this.goodBar.width = norm > 0 ? norm * 268 : 0;
        this.evilBar.width = norm < 0 ? -norm * 268 : 0;

        //  Shift world lighting, companions, and hero halo/skulls with alignment
        const label = this.displayAlign > 20 ? 'PARAGON' : (this.displayAlign < -20 ? 'RENEGADE' : 'NEUTRAL');
        const col = this.displayAlign > 20 ? '#4ade80' : (this.displayAlign < -20 ? '#f87171' : '#fde047');
        this.rankText.setText(`${label} (${Math.round(this.displayAlign) >= 0 ? '+' : ''}${Math.round(this.displayAlign)})`).setColor(col);

        const r = Math.round(Phaser.Math.Linear(210, 175, (norm + 1) * 0.5));
        const g = Math.round(Phaser.Math.Linear(95, 230, (norm + 1) * 0.5));
        const b = Math.round(Phaser.Math.Linear(120, 255, (norm + 1) * 0.5));
        this.bg.setTint(Phaser.Display.Color.GetColor(r, g, b));

        this.ally.setAlpha(Phaser.Math.Clamp(0.2 + norm * 0.85, 0.15, 1));
        this.shadow.setAlpha(Phaser.Math.Clamp(0.2 - norm * 0.85, 0.15, 1));

        this.auraGfx.clear();
        const pulse = Math.sin(time * 0.006) * 8;
        if (norm > 0.08)
        {
            this.auraGfx.lineStyle(4, 0x4ade80, norm * 0.85);
            this.auraGfx.strokeCircle(400, 282, 68 + pulse);
            this.auraGfx.lineStyle(2, 0xfde047, norm * 0.65);
            this.auraGfx.strokeCircle(400, 282, 86 - pulse * 0.6);
            this.hero.setTint(0xdcfce7);
            this.skulls.forEach((s) => s.setAlpha(0));
        }
        else if (norm < -0.08)
        {
            const mag = -norm;
            this.auraGfx.lineStyle(4, 0xef4444, mag * 0.85);
            this.auraGfx.strokeCircle(400, 282, 66 + pulse);
            this.hero.setTint(0xfca5a5);
            this.skulls[0].setAlpha(mag).setY(242 + Math.sin(time * 0.005) * 10);
            this.skulls[1].setAlpha(mag).setY(242 - Math.sin(time * 0.005) * 10);
        }
        else
        {
            this.hero.clearTint();
            this.skulls.forEach((s) => s.setAlpha(0));
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b101d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
