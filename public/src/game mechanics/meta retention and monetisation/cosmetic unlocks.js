class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Cosmetic Unlocks', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 5
        }).setOrigin(0.5);

        //  Left Hero Showcase Stage
        this.add.rectangle(230, 294, 344, 412, 0x0f172a, 0.84).setStrokeStyle(2, 0x6366f1);
        this.add.ellipse(230, 376, 190, 44, 0x312e81, 0.85).setStrokeStyle(2, 0x818cf8);

        this.anims.create({
            key: 'cos-idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'cos-attack',
            frames: this.anims.generateFrameNames('knight', { prefix: 'attack_A/frame', start: 0, end: 13, zeroPad: 4 }),
            frameRate: 20,
            repeat: 0
        });

        //  Flowing Cape layer drawn behind the knight
        this.capeGfx = this.add.graphics();

        //  Animated Knight showcase sprite
        this.hero = this.add.sprite(252, 374, 'knight', 'idle/frame0000').setOrigin(0.5, 1).setScale(3.6);
        this.hero.play('cos-idle');
        this.hero.on('animationcomplete-cos-attack', () => this.hero.play('cos-idle'));

        //  Crown & Halo cosmetic overlays on top of knight
        this.crownGfx = this.add.graphics();
        this.drawCrown();

        this.haloGfx = this.add.graphics();
        this.drawHalo();

        //  Sparkle aura emitter
        this.auraEmitter = this.add.particles(230, 290, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            lifespan: 700,
            speed: { min: 20, max: 65 },
            scale: { start: 0.3, end: 0 },
            blendMode: 'ADD',
            frequency: 110,
            emitZone: { type: 'random', source: new Phaser.Geom.Circle(0, 0, 62) }
        });

        //  Unchanging Balance Stats Box (core point of Cosmetic Unlocks!)
        this.statsBox = this.add.rectangle(230, 446, 308, 70, 0x14532d, 0.88).setStrokeStyle(2, 0x4ade80);
        this.add.text(230, 428, 'ATK: 25    DEF: 20    SPD: 15', {
            font: 'bold 16px Arial',
            fill: '#ffffff'
        }).setOrigin(0.5);
        this.statsNote = this.add.text(230, 456, 'SAME STATS — 100% COSMETIC ONLY', {
            font: 'bold 12px Arial',
            fill: '#86efac'
        }).setOrigin(0.5);

        //  Right Wardrobe Panel (6 visual cosmetics)
        this.add.rectangle(594, 294, 344, 412, 0x0f172a, 0.88).setStrokeStyle(2, 0xfacc15);
        this.add.text(594, 114, 'WARDROBE & SKINS', {
            font: 'bold 18px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);

        this.cosmetics = [
            { id: 'crown', name: 'Royal Crown', color: 0xfacc15, unlocked: true, equipped: true },
            { id: 'cape', name: 'Hero Cape', color: 0xef4444, unlocked: true, equipped: true },
            { id: 'halo', name: 'Golden Halo', color: 0xfef08a, unlocked: true, equipped: false },
            { id: 'aura', name: 'Star Aura', color: 0x38bdf8, unlocked: true, equipped: true },
            { id: 'ruby', name: 'Ruby Tint', color: 0xf43f5e, unlocked: false, equipped: false },
            { id: 'gold', name: 'Gold Armor', color: 0xf59e0b, unlocked: false, equipped: false }
        ];

        this.wardrobeCards = this.cosmetics.map((item, i) =>
        {
            const col = i % 2;
            const row = Math.floor(i / 2);
            const cx = 514 + col * 160;
            const cy = 186 + row * 94;

            const bg = this.add.rectangle(cx, cy, 146, 80, 0x1e293b, 0.94)
                .setStrokeStyle(2, 0x475569)
                .setInteractive({ useHandCursor: true });

            const swatch = this.add.circle(cx - 46, cy, 18, item.color).setStrokeStyle(2, 0xffffff);
            const title = this.add.text(cx - 18, cy - 12, item.name, {
                font: 'bold 13px Arial',
                fill: '#f8fafc'
            }).setOrigin(0, 0.5);
            const status = this.add.text(cx - 18, cy + 12, '', {
                font: 'bold 11px Arial',
                fill: '#94a3b8'
            }).setOrigin(0, 0.5);

            bg.on('pointerdown', () => this.toggleCosmetic(item));
            return { item, bg, swatch, title, status, cx, cy };
        });

        //  Strike Pose Button
        const poseBtn = this.add.rectangle(594, 456, 224, 42, 0x4f46e5)
            .setStrokeStyle(2, 0xa5b4fc)
            .setInteractive({ useHandCursor: true });
        this.add.text(594, 456, 'TEST ATTACK POSE', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        poseBtn.on('pointerdown', () => this.hero.play('cos-attack'));

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 450,
            speed: { min: 60, max: 160 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.add.text(400, 566, 'Click any Wardrobe item to unlock or equip  |  Visual style changes while combat stats stay identical', {
            font: '14px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        this.applyVisuals();

        //  Auto-equip Golden Halo at 450ms for lively screenshot + stat confirmation flash
        this.time.delayedCall(450, () => this.toggleCosmetic(this.cosmetics[2]));
    }

    drawCrown ()
    {
        this.crownGfx.clear();
        this.crownGfx.fillStyle(0xfacc15, 1);
        this.crownGfx.fillTriangle(211, 240, 215, 220, 224, 236);
        this.crownGfx.fillTriangle(222, 236, 231, 214, 240, 236);
        this.crownGfx.fillTriangle(238, 236, 247, 220, 251, 240);
        this.crownGfx.fillRect(211, 236, 40, 10);
        this.crownGfx.fillStyle(0xef4444, 1);
        this.crownGfx.fillCircle(231, 241, 3);
    }

    drawHalo ()
    {
        this.haloGfx.clear();
        this.haloGfx.lineStyle(4, 0xfef08a, 0.95);
        this.haloGfx.strokeEllipse(231, 196, 56, 16);
    }

    toggleCosmetic (item)
    {
        if (!item.unlocked)
        {
            item.unlocked = true;
            item.equipped = true;
        }
        else
        {
            item.equipped = !item.equipped;
        }

        //  Keep armor tints mutually exclusive
        if (item.equipped && (item.id === 'ruby' || item.id === 'gold'))
        {
            const other = this.cosmetics.find((c) => (c.id === 'ruby' || c.id === 'gold') && c.id !== item.id);
            other.equipped = false;
        }

        this.burst.explode(16, 230, 280);
        this.tweens.add({ targets: this.statsBox, scaleX: 1.05, scaleY: 1.08, duration: 120, yoyo: true });
        this.applyVisuals();
    }

    applyVisuals ()
    {
        const byId = Object.fromEntries(this.cosmetics.map((c) => [ c.id, c ]));

        this.crownGfx.setVisible(byId.crown.equipped);
        this.capeGfx.setVisible(byId.cape.equipped);
        this.haloGfx.setVisible(byId.halo.equipped);
        this.auraEmitter.emitting = byId.aura.equipped;

        if (byId.ruby.equipped)
        {
            this.hero.setTint(0xff8fa3);
        }
        else if (byId.gold.equipped)
        {
            this.hero.setTint(0xfde047);
        }
        else
        {
            this.hero.clearTint();
        }

        this.wardrobeCards.forEach((w) =>
        {
            if (!w.item.unlocked)
            {
                w.bg.setFillStyle(0x0f172a, 0.9).setStrokeStyle(1.5, 0x475569);
                w.status.setText('🔒 UNLOCK').setColor('#fbbf24');
            }
            else if (w.item.equipped)
            {
                w.bg.setFillStyle(0x14532d, 0.92).setStrokeStyle(2.5, 0x4ade80);
                w.status.setText('EQUIPPED ✓').setColor('#86efac');
            }
            else
            {
                w.bg.setFillStyle(0x1e293b, 0.94).setStrokeStyle(2, 0x64748b);
                w.status.setText('EQUIP').setColor('#94a3b8');
            }
        });
    }

    update (time)
    {
        //  Gentle fluttering hero cape & floating halo
        this.haloGfx.y = Math.sin(time * 0.005) * 4;

        this.capeGfx.clear();
        if (this.cosmetics[1].equipped)
        {
            const sway = Math.sin(time * 0.006) * 9;
            this.capeGfx.fillStyle(0xdc2626, 1);
            this.capeGfx.fillPoints([
                { x: 214, y: 274 },
                { x: 244, y: 274 },
                { x: 168 + sway, y: 368 },
                { x: 142 + sway, y: 352 }
            ], true);
            this.capeGfx.lineStyle(2, 0xfacc15, 0.9);
            this.capeGfx.strokePoints([
                { x: 214, y: 274 },
                { x: 142 + sway, y: 352 },
                { x: 168 + sway, y: 368 }
            ], false);
        }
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
