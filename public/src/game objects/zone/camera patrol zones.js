class Example extends Phaser.Scene
{
    sectors = [];
    drone;
    autoPatrol = true;
    targetX = 400;
    targetY = 310;
    telemetryText;

    preload ()
    {
        this.load.image('drone', 'assets/sprites/orb-blue.png');
    }

    create ()
    {
        this.add.text(400, 18, 'Zone: Quadrant Security Sectors & Overlap Telemetry', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 44, 'Four invisible Zone volumes detect which sector the patrolling drone enters in real time', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        const specs = [
            { name: 'SECTOR NW — REACTOR', x: 215, y: 196, color: 0x38bdf8, hex: '#38bdf8' },
            { name: 'SECTOR NE — HANGAR', x: 585, y: 196, color: 0x4ade80, hex: '#4ade80' },
            { name: 'SECTOR SW — LABS', x: 215, y: 416, color: 0xfbbf24, hex: '#fbbf24' },
            { name: 'SECTOR SE — VAULT', x: 585, y: 416, color: 0xf472b6, hex: '#f472b6' }
        ];

        for (const s of specs)
        {
            const zone = this.add.zone(s.x, s.y, 344, 198);
            this.physics.add.existing(zone, true);

            const box = this.add.rectangle(s.x, s.y, 344, 198, s.color, 0.1)
                .setStrokeStyle(2, s.color, 0.65);

            const label = this.add.text(s.x, s.y - 74, s.name, {
                fontFamily: 'monospace',
                fontSize: '13px',
                fontStyle: 'bold',
                color: s.hex
            }).setOrigin(0.5);

            const counter = this.add.text(s.x, s.y + 74, 'Entries: 0', {
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#cbd5e1'
            }).setOrigin(0.5);

            this.sectors.push({ zone, box, label, counter, spec: s, inside: false, entries: 0 });
        }

        this.drone = this.physics.add.image(400, 306, 'drone').setScale(2.2).setDepth(10);

        this.telemetryText = this.add.text(400, 558, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.input.on('pointermove', (pointer) =>
        {
            if (pointer.x > 40 && pointer.x < 760 && pointer.y > 90 && pointer.y < 520)
            {
                this.autoPatrol = false;
                this.targetX = pointer.x;
                this.targetY = pointer.y;
            }
        });

        this.input.on('pointerdown', () =>
        {
            this.autoPatrol = true;
        });

        this.input.keyboard.on('keydown-R', () =>
        {
            this.autoPatrol = true;
        });
    }

    update (time)
    {
        const t = time * 0.0014;

        if (this.autoPatrol)
        {
            this.drone.x = 400 + Math.cos(t) * 230;
            this.drone.y = 306 + Math.sin(t * 2) * 120;
        }
        else
        {
            this.drone.x = Phaser.Math.Linear(this.drone.x, this.targetX, 0.16);
            this.drone.y = Phaser.Math.Linear(this.drone.y, this.targetY, 0.16);
        }

        let activeName = 'CORRIDOR (BETWEEN ZONES)';

        for (const sector of this.sectors)
        {
            const hit = this.physics.overlap(this.drone, sector.zone);

            if (hit && !sector.inside)
            {
                sector.entries++;
                sector.counter.setText('Entries: ' + sector.entries);
            }

            sector.inside = hit;
            sector.box.setFillStyle(sector.spec.color, hit ? 0.34 : 0.08);
            sector.box.setStrokeStyle(hit ? 3 : 2, sector.spec.color, hit ? 1 : 0.5);

            if (hit)
            {
                activeName = sector.spec.name;
            }
        }

        this.telemetryText.setText(
            `Active: ${activeName}  |  Move pointer: steer  |  Click / R: auto-patrol`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c1220',
    physics: {
        default: 'arcade',
        arcade: { debug: false }
    },
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
