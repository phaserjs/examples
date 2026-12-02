class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('ship1', 'assets/sprites/x2kship.png');
        this.load.image('ship2', 'assets/sprites/xenon2_ship.png');
        this.load.image('ship3', 'assets/sprites/thrust_ship2.png');
        this.load.atlas('darkui', 'assets/ui/dark-ui.png', 'assets/ui/dark-ui.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600);
        this.add.rectangle(400, 566, 800, 68, 0x090d16, 0.94);

        this.add.text(400, 24, 'Customisation', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.paints = [
            { name: 'Cobalt', color: 0x38bdf8 },
            { name: 'Crimson', color: 0xef4444 },
            { name: 'Emerald', color: 0x22c55e },
            { name: 'Solar', color: 0xfacc15 },
            { name: 'Violet', color: 0xa855f7 }
        ];
        this.hulls = [
            { name: 'INTERCEPTOR', key: 'ship1', scale: 1.55, angle: -90, atk: 20, def: 15, spd: 35 },
            { name: 'VANGUARD', key: 'ship2', scale: 2.1, angle: 0, atk: 30, def: 30, spd: 20 },
            { name: 'SCOUT', key: 'ship3', scale: 3.1, angle: 0, atk: 15, def: 15, spd: 45 }
        ];
        this.weapons = [
            { name: 'None', atk: 0, color: 0x64748b },
            { name: 'Twin Lasers', atk: 30, color: 0x38bdf8 },
            { name: 'Heavy Cannons', atk: 55, color: 0xf97316 }
        ];
        this.shields = [
            { name: 'None', def: 0, color: 0x64748b },
            { name: 'Ion Ring', def: 35, color: 0x38bdf8 },
            { name: 'Aegis Hex', def: 60, color: 0xa855f7 }
        ];
        this.engines = [
            { name: 'Ion', spd: 15, frame: 'blue' },
            { name: 'Plasma', spd: 35, frame: 'yellow' },
            { name: 'Hyperdrive', spd: 55, frame: 'red' }
        ];

        this.sel = { paint: 0, hull: 0, weapon: 1, shield: 1, engine: 1 };
        this.autoDemo = true;

        //  Holographic Hangar Pad
        const padGfx = this.add.graphics();
        padGfx.fillStyle(0x0ea5e9, 0.14);
        padGfx.fillEllipse(400, 366, 230, 56);
        padGfx.lineStyle(2, 0x38bdf8, 0.7);
        padGfx.strokeEllipse(400, 366, 230, 56);
        padGfx.lineStyle(2, 0x7dd3fc, 0.45);
        padGfx.strokeEllipse(400, 366, 155, 36);

        //  Thruster particle stream beneath the ship
        this.thruster = this.add.particles(400, 314, 'flares', {
            frame: 'yellow',
            lifespan: 360,
            speedY: { min: 90, max: 185 },
            speedX: { min: -18, max: 18 },
            scale: { start: 0.45, end: 0 },
            frequency: 28,
            blendMode: 'ADD'
        });

        //  Central Customisable Ship Container
        this.shipContainer = this.add.container(400, 256);
        this.moduleGfx = this.add.graphics();
        this.hullSprite = this.add.image(0, 0, 'ship1').setScale(1.55);
        this.shieldGfx = this.add.graphics();
        this.shipContainer.add([ this.moduleGfx, this.hullSprite, this.shieldGfx ]);

        this.boltsGfx = this.add.graphics();
        this.bolts = [];

        //  Left Panel: Paint Swatches & Hull Chassis
        this.add.rectangle(118, 282, 200, 368, 0x0f172a, 0.9).setStrokeStyle(2, 0x334155);
        this.add.text(118, 122, 'HULL PAINT', { font: 'bold 14px Arial', fill: '#7dd3fc' }).setOrigin(0.5);

        this.paintBtns = [];
        this.paints.forEach((p, idx) =>
        {
            const col = idx % 3;
            const row = Math.floor(idx / 3);
            const sx = 64 + col * 54;
            const sy = 162 + row * 46;
            const sw = this.add.rectangle(sx, sy, 38, 34, p.color)
                .setStrokeStyle(2, 0x94a3b8)
                .setInteractive({ useHandCursor: true });
            sw.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.sel.paint = idx;
                this.applyLoadout();
            });
            this.paintBtns.push(sw);
        });

        this.add.text(118, 266, 'CHASSIS', { font: 'bold 14px Arial', fill: '#7dd3fc' }).setOrigin(0.5);
        this.hullBtns = [];
        this.hulls.forEach((h, idx) =>
        {
            const hy = 304 + idx * 46;
            const btn = this.add.rectangle(118, hy, 168, 36, 0x1e293b)
                .setStrokeStyle(2, 0x475569)
                .setInteractive({ useHandCursor: true });
            this.add.text(118, hy, h.name, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
            btn.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.sel.hull = idx;
                this.applyLoadout();
            });
            this.hullBtns.push(btn);
        });

        //  Right Panel: Loadout Modules & Live Stat Bars
        this.add.rectangle(682, 282, 200, 368, 0x0f172a, 0.9).setStrokeStyle(2, 0x334155);
        this.add.text(682, 122, 'LOADOUT', { font: 'bold 14px Arial', fill: '#fde047' }).setOrigin(0.5);

        this.modLabels = {};
        const modDefs = [
            { key: 'weapon', list: this.weapons, title: 'WEAPONS', y: 162 },
            { key: 'shield', list: this.shields, title: 'SHIELD', y: 214 },
            { key: 'engine', list: this.engines, title: 'ENGINE', y: 266 }
        ];
        modDefs.forEach((m) =>
        {
            const btn = this.add.rectangle(682, m.y, 172, 40, 0x1e293b)
                .setStrokeStyle(2, 0x64748b)
                .setInteractive({ useHandCursor: true });
            const lbl = this.add.text(682, m.y, '', { font: 'bold 12px Arial', fill: '#ffffff', align: 'center' }).setOrigin(0.5);
            btn.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.sel[m.key] = (this.sel[m.key] + 1) % m.list.length;
                this.applyLoadout();
            });
            this.modLabels[m.key] = { title: m.title, lbl };
        });

        //  Stat Bars using verified dark-ui track frames
        this.add.text(682, 314, 'SHIP STATS', { font: 'bold 13px Arial', fill: '#cbd5e1' }).setOrigin(0.5);
        const statSpecs = [
            { key: 'atk', label: 'ATK', frame: 'track-red', y: 344 },
            { key: 'def', label: 'DEF', frame: 'track-blue', y: 382 },
            { key: 'spd', label: 'SPD', frame: 'track-green', y: 420 }
        ];
        this.statBars = {};
        statSpecs.forEach((s) =>
        {
            this.add.text(602, s.y, s.label, { font: 'bold 12px Arial', fill: '#e2e8f0' }).setOrigin(0, 0.5);
            this.add.image(642, s.y, 'darkui', 'track-empty').setOrigin(0, 0.5).setDisplaySize(124, 14);
            const fill = this.add.image(642, s.y, 'darkui', s.frame).setOrigin(0, 0.5).setDisplaySize(60, 14);
            this.statBars[s.key] = fill;
        });

        //  Bottom Action Buttons
        const fireBtn = this.add.rectangle(316, 488, 164, 40, 0xdc2626)
            .setStrokeStyle(2, 0xfca5a5)
            .setInteractive({ useHandCursor: true });
        this.add.text(316, 488, 'TEST FIRE', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        fireBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.testFire();
        });

        const randBtn = this.add.rectangle(492, 488, 164, 40, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd)
            .setInteractive({ useHandCursor: true });
        this.add.text(492, 488, 'RANDOMIZE', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        randBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.sel.paint = Phaser.Math.Between(0, this.paints.length - 1);
            this.sel.hull = Phaser.Math.Between(0, this.hulls.length - 1);
            this.sel.weapon = Phaser.Math.Between(0, this.weapons.length - 1);
            this.sel.shield = Phaser.Math.Between(0, this.shields.length - 1);
            this.sel.engine = Phaser.Math.Between(0, this.engines.length - 1);
            this.applyLoadout();
            this.testFire();
        });

        this.applyLoadout();
        this.time.delayedCall(620, () => this.testFire());

        //  Auto-showcase cycling paint & modules until player takes over
        this.time.addEvent({
            delay: 2400,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                this.sel.paint = (this.sel.paint + 1) % this.paints.length;
                this.sel.weapon = (this.sel.weapon + 1) % this.weapons.length;
                this.sel.shield = (this.sel.shield + 1) % this.shields.length;
                this.applyLoadout();
                this.testFire();
            }
        });

        this.add.text(400, 568, 'Swap Hull Paint, Chassis, Weapons, Shield & Engine — Every upgrade updates both ship visuals and live stats!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    applyLoadout ()
    {
        const paint = this.paints[this.sel.paint];
        const hull = this.hulls[this.sel.hull];
        const wep = this.weapons[this.sel.weapon];
        const shd = this.shields[this.sel.shield];
        const eng = this.engines[this.sel.engine];

        this.hullSprite.setTexture(hull.key).setScale(hull.scale).setAngle(hull.angle).setTint(paint.color);

        //  Draw attached wing weapon pods
        this.moduleGfx.clear();
        if (this.sel.weapon === 1)
        {
            this.moduleGfx.fillStyle(0x94a3b8, 1);
            this.moduleGfx.fillRect(-68, -6, 14, 34);
            this.moduleGfx.fillRect(54, -6, 14, 34);
            this.moduleGfx.fillStyle(wep.color, 1);
            this.moduleGfx.fillRect(-65, -20, 8, 16);
            this.moduleGfx.fillRect(57, -20, 8, 16);
        }
        else if (this.sel.weapon === 2)
        {
            this.moduleGfx.fillStyle(0x475569, 1);
            this.moduleGfx.fillRect(-76, -12, 22, 46);
            this.moduleGfx.fillRect(54, -12, 22, 46);
            this.moduleGfx.fillStyle(wep.color, 1);
            this.moduleGfx.fillRect(-72, -30, 14, 20);
            this.moduleGfx.fillRect(58, -30, 14, 20);
        }

        //  Update engine exhaust particle frame and intensity
        this.thruster.setConfig({
            frame: eng.frame,
            lifespan: 280 + this.sel.engine * 110,
            speedY: { min: 90 + this.sel.engine * 40, max: 165 + this.sel.engine * 55 },
            scale: { start: 0.36 + this.sel.engine * 0.14, end: 0 },
            frequency: 34 - this.sel.engine * 8,
            blendMode: 'ADD'
        });

        //  Refresh UI buttons & animate stat bars
        this.paintBtns.forEach((sw, i) => sw.setStrokeStyle(i === this.sel.paint ? 4 : 2, i === this.sel.paint ? 0xffffff : 0x64748b));
        this.hullBtns.forEach((b, i) => b.setFillStyle(i === this.sel.hull ? 0x334155 : 0x1e293b).setStrokeStyle(i === this.sel.hull ? 3 : 2, i === this.sel.hull ? 0xfacc15 : 0x475569));

        this.modLabels.weapon.lbl.setText(`WEAPONS\n${wep.name}`);
        this.modLabels.shield.lbl.setText(`SHIELD\n${shd.name}`);
        this.modLabels.engine.lbl.setText(`ENGINE\n${eng.name}`);

        const atkW = Math.min(124, Math.max(12, ((hull.atk + wep.atk) / 90) * 124));
        const defW = Math.min(124, Math.max(12, ((hull.def + shd.def) / 90) * 124));
        const spdW = Math.min(124, Math.max(12, ((hull.spd + eng.spd) / 100) * 124));

        this.tweens.add({ targets: this.statBars.atk, displayWidth: atkW, duration: 220 });
        this.tweens.add({ targets: this.statBars.def, displayWidth: defW, duration: 220 });
        this.tweens.add({ targets: this.statBars.spd, displayWidth: spdW, duration: 220 });
    }

    testFire ()
    {
        const wep = this.weapons[this.sel.weapon];
        const col = this.sel.weapon === 0 ? 0xfacc15 : wep.color;
        const offsets = this.sel.weapon === 0 ? [ 0 ] : [ -62, 62 ];
        offsets.forEach((ox) =>
        {
            this.bolts.push({ x: this.shipContainer.x + ox, y: this.shipContainer.y - 34, color: col });
        });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.shipContainer.y = 256 + Math.sin(time * 0.004) * 7;
        this.thruster.setPosition(400, this.shipContainer.y + 56);

        //  Draw pulsing energy shield aura around ship
        const sg = this.shieldGfx;
        sg.clear();
        if (this.sel.shield > 0)
        {
            const shd = this.shields[this.sel.shield];
            const pulse = 0.5 + 0.35 * Math.sin(time * 0.008);
            sg.lineStyle(3, shd.color, pulse);
            sg.fillStyle(shd.color, 0.09);
            if (this.sel.shield === 1)
            {
                sg.fillCircle(0, 0, 88);
                sg.strokeCircle(0, 0, 88);
            }
            else
            {
                const pts = [];
                for (let k = 0; k < 6; k++)
                {
                    const a = (Math.PI / 3) * k + time * 0.0008;
                    pts.push({ x: Math.cos(a) * 94, y: Math.sin(a) * 94 });
                }
                sg.fillPoints(pts, true);
                sg.strokePoints(pts, true);
            }
        }

        //  Advance test-fire weapon bolts
        this.boltsGfx.clear();
        for (let i = this.bolts.length - 1; i >= 0; i--)
        {
            const b = this.bolts[i];
            b.y -= 480 * dt;
            this.boltsGfx.fillStyle(b.color, 1);
            this.boltsGfx.fillRoundedRect(b.x - 4, b.y - 16, 8, 28, 4);
            this.boltsGfx.fillStyle(0xffffff, 0.9);
            this.boltsGfx.fillRect(b.x - 2, b.y - 12, 4, 18);
            if (b.y < 52)
            {
                this.bolts.splice(i, 1);
            }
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
