class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/grass.jpg');
        this.load.image('truck', 'assets/sprites/car-yellow.png');
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600);
        this.add.rectangle(400, 300, 800, 600, 0x0f172a, 0.36);

        //  Scenic map river across the valley
        const mapGfx = this.add.graphics();
        mapGfx.lineStyle(32, 0x0284c7, 0.55);
        const curve = new Phaser.Curves.QuadraticBezier(
            new Phaser.Math.Vector2(360, 50),
            new Phaser.Math.Vector2(470, 290),
            new Phaser.Math.Vector2(340, 500)
        );
        curve.draw(mapGfx, 28);
        mapGfx.lineStyle(18, 0x38bdf8, 0.45);
        curve.draw(mapGfx, 28);

        this.add.rectangle(400, 540, 800, 120, 0x0f172a, 0.94);

        this.add.text(400, 26, 'Logistics & Routes', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top Revenue HUD
        this.add.rectangle(400, 76, 650, 42, 0x0f172a, 0.9).setStrokeStyle(2, 0xfacc15);
        this.add.image(108, 76, 'match3', 'Match3_Icon_28').setDisplaySize(26, 26);
        this.hudText = this.add.text(132, 76, '', { font: 'bold 16px Arial', fill: '#f8fafc' }).setOrigin(0, 0.5);

        this.routeGfx = this.add.graphics().setDepth(3);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            lifespan: 420,
            speed: { min: 45, max: 115 },
            scale: { start: 0.34, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(30);

        //  4 Regional Town Depots
        this.towns = [
            { id: 0, name: 'OREVALE', x: 146, y: 174, tex: 'match3', frame: 'Match3_Icon_24', tag: 'ORE' },
            { id: 1, name: 'STEELPORT', x: 654, y: 164, tex: 'crate', frame: null, tag: 'GOODS' },
            { id: 2, name: 'GOLDHAVEN', x: 632, y: 422, tex: 'match3', frame: 'Match3_Icon_28', tag: 'MARKET' },
            { id: 3, name: 'FARMSTEAD', x: 168, y: 428, tex: 'match3', frame: 'Match3_Icon_10', tag: 'GRAIN' }
        ];

        this.selectedTown = null;
        this.selectRing = this.add.circle(-100, -100, 44, 0x000000, 0).setStrokeStyle(4, 0xfacc15).setDepth(9);

        this.towns.forEach((t) =>
        {
            const pad = this.add.rectangle(t.x, t.y, 118, 76, 0x1e293b, 0.94)
                .setStrokeStyle(2.5, 0x94a3b8)
                .setInteractive({ useHandCursor: true })
                .setDepth(6);

            if (t.frame)
            {
                this.add.image(t.x - 32, t.y - 6, t.tex, t.frame).setDisplaySize(32, 32).setDepth(7);
            }
            else
            {
                this.add.image(t.x - 32, t.y - 6, t.tex).setDisplaySize(30, 30).setDepth(7);
            }

            this.add.text(t.x + 18, t.y - 12, t.tag, { font: 'bold 11px Arial', fill: '#fde047' }).setOrigin(0.5).setDepth(7);
            this.add.text(t.x, t.y + 22, t.name, {
                font: 'bold 12px Arial',
                fill: '#f8fafc',
                stroke: '#000000',
                strokeThickness: 2
            }).setOrigin(0.5).setDepth(7);

            pad.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.onTownClick(t.id);
            });
        });

        this.allPairs = [ [ 0, 1 ], [ 1, 2 ], [ 0, 3 ], [ 3, 2 ], [ 0, 2 ], [ 3, 1 ] ];
        this.routeColors = [ 0xfacc15, 0x38bdf8, 0x4ade80, 0xf472b6, 0xfb923c, 0xa78bfa ];
        this.routes = [];
        this.vehicles = [];
        this.cash = 240;
        this.deliveries = 6;
        this.autoDemo = true;
        this.demoTimer = 0;

        //  Pre-build 3 active transport lines with running cargo vehicles
        this.addRoute(0, 1, 0.35);
        this.addRoute(1, 2, 0.68);
        this.addRoute(0, 3, 0.52);

        //  Bottom quick-action buttons
        const routeBtn = this.add.rectangle(265, 514, 240, 42, 0x16a34a)
            .setStrokeStyle(2, 0x86efac)
            .setInteractive({ useHandCursor: true });
        this.add.text(265, 514, '+ BUILD NEW ROUTE ($60)', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        routeBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            const missing = this.allPairs.find(([ a, b ]) => !this.hasRoute(a, b));
            if (missing && this.cash >= 60)
            {
                this.cash -= 60;
                this.addRoute(missing[0], missing[1], 0.1);
            }
        });

        const fleetBtn = this.add.rectangle(535, 514, 240, 42, 0x0284c7)
            .setStrokeStyle(2, 0x7dd3fc)
            .setInteractive({ useHandCursor: true });
        this.add.text(535, 514, '+ ADD EXPRESS TRUCK ($40)', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        fleetBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            if (this.cash >= 40 && this.vehicles.length < 12)
            {
                this.cash -= 40;
                const r = this.routes[this.vehicles.length % this.routes.length];
                this.spawnVehicle(r, 0.05);
                this.refreshHUD();
            }
        });

        this.add.text(400, 574, 'Click any two Towns to open a new transport line  |  Add more Routes & Trucks to maximize delivery profits', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.redrawRoutes();
        this.refreshHUD();
    }

    hasRoute (a, b)
    {
        return this.routes.some((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a));
    }

    onTownClick (id)
    {
        if (this.selectedTown === null)
        {
            this.selectedTown = id;
            this.selectRing.setPosition(this.towns[id].x, this.towns[id].y);
            return;
        }

        if (this.selectedTown !== id && !this.hasRoute(this.selectedTown, id))
        {
            if (this.cash >= 60)
            {
                this.cash -= 60;
                this.addRoute(this.selectedTown, id, 0.08);
            }
        }

        this.selectedTown = null;
        this.selectRing.setPosition(-100, -100);
    }

    addRoute (a, b, startT)
    {
        const color = this.routeColors[this.routes.length % this.routeColors.length];
        const route = { a, b, color };
        this.routes.push(route);
        this.spawnVehicle(route, startT);
        this.redrawRoutes();
        this.refreshHUD();
    }

    spawnVehicle (route, startT)
    {
        const sprite = this.add.image(0, 0, 'truck')
            .setScale(0.45)
            .setTint(route.color)
            .setDepth(14);
        this.vehicles.push({ route, sprite, t: startT, dir: 1, speed: 0.28 + (this.vehicles.length % 3) * 0.04 });
    }

    redrawRoutes ()
    {
        this.routeGfx.clear();

        //  Faint blueprint guides for unbuilt lines
        for (const [ a, b ] of this.allPairs)
        {
            if (!this.hasRoute(a, b))
            {
                const ta = this.towns[a];
                const tb = this.towns[b];
                this.routeGfx.lineStyle(2, 0x94a3b8, 0.22);
                this.routeGfx.lineBetween(ta.x, ta.y, tb.x, tb.y);
            }
        }

        //  Active high-contrast transport lines with track ties
        for (const r of this.routes)
        {
            const ta = this.towns[r.a];
            const tb = this.towns[r.b];
            this.routeGfx.lineStyle(9, 0x0f172a, 0.85);
            this.routeGfx.lineBetween(ta.x, ta.y, tb.x, tb.y);
            this.routeGfx.lineStyle(3.5, r.color, 0.95);
            this.routeGfx.lineBetween(ta.x, ta.y, tb.x, tb.y);
        }
    }

    refreshHUD ()
    {
        this.hudText.setText(`TREASURY: $${this.cash}    |    ROUTES: ${this.routes.length}/6    |    VEHICLES: ${this.vehicles.length}    |    DELIVERIES: ${this.deliveries}`);
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        for (const v of this.vehicles)
        {
            const ta = this.towns[v.route.a];
            const tb = this.towns[v.route.b];

            v.t += v.dir * v.speed * dt;
            if (v.t >= 1 || v.t <= 0)
            {
                v.t = Phaser.Math.Clamp(v.t, 0, 1);
                v.dir *= -1;

                const hub = v.t >= 0.5 ? tb : ta;
                this.cash += 35;
                this.deliveries++;
                this.sparks.explode(10, hub.x, hub.y);

                const pop = this.add.text(hub.x, hub.y - 36, '+$35', {
                    font: 'bold 15px Arial',
                    fill: '#4ade80',
                    stroke: '#000000',
                    strokeThickness: 3
                }).setOrigin(0.5).setDepth(35);
                this.tweens.add({ targets: pop, y: pop.y - 28, alpha: 0, duration: 700, onComplete: () => pop.destroy() });
                this.refreshHUD();
            }

            const x = Phaser.Math.Linear(ta.x, tb.x, v.t);
            const y = Phaser.Math.Linear(ta.y, tb.y, v.t);
            const ang = v.dir > 0
                ? Phaser.Math.Angle.Between(ta.x, ta.y, tb.x, tb.y)
                : Phaser.Math.Angle.Between(tb.x, tb.y, ta.x, ta.y);

            v.sprite.setPosition(x, y).setRotation(ang);
        }

        if (this.autoDemo)
        {
            this.demoTimer += delta;
            if (this.demoTimer >= 2600 && this.routes.length < 5 && this.cash >= 60)
            {
                this.demoTimer = 0;
                const missing = this.allPairs.find(([ a, b ]) => !this.hasRoute(a, b));
                if (missing)
                {
                    this.cash -= 60;
                    this.addRoute(missing[0], missing[1], 0.1);
                }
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
