class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('dude', 'assets/sprites/phaser-dude.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Geom.Intersects Line-of-Sight Raycast Against Obstacles', {
            fontFamily: 'Arial',
            fontSize: '21px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Solid obstacle rectangles blocking line of sight
        this.walls = [
            new Phaser.Geom.Rectangle(220, 160, 120, 70),
            new Phaser.Geom.Rectangle(460, 190, 90, 180),
            new Phaser.Geom.Rectangle(210, 355, 160, 65)
        ];

        const wallGfx = this.add.graphics();
        for (const r of this.walls)
        {
            wallGfx.fillStyle(0x2b3e58, 1);
            wallGfx.fillRectShape(r);
            wallGfx.lineStyle(3, 0x66aaff, 1);
            wallGfx.strokeRectShape(r);
        }

        this.guard = this.add.sprite(120, 300, 'dude').setScale(2).setTint(0xffaa44);
        this.target = this.add.sprite(660, 300, 'dude').setScale(2).setTint(0x55ff99);

        this.ray = new Phaser.Geom.Line();
        this.rayGfx = this.add.graphics();
        this.manual = false;

        this.status = this.add.text(400, 558, '', {
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#ffee88'
        }).setOrigin(0.5);

        this.input.on('pointermove', (p) =>
        {
            this.manual = true;
            this.target.setPosition(Phaser.Math.Clamp(p.x, 40, 760), Phaser.Math.Clamp(p.y, 70, 520));
        });
    }

    update (time)
    {
        if (!this.manual)
        {
            this.target.x = 640 + Math.cos(time * 0.0014) * 90;
            this.target.y = 300 + Math.sin(time * 0.002) * 185;
        }

        this.ray.setTo(this.guard.x, this.guard.y, this.target.x, this.target.y);

        //  Find the closest wall intersection point along the ray
        let closestHit = null;
        let closestDist = Infinity;

        for (const wall of this.walls)
        {
            const hits = Phaser.Geom.Intersects.GetLineToRectangle(this.ray, wall);
            for (const pt of hits)
            {
                const d = Phaser.Math.Distance.Between(this.guard.x, this.guard.y, pt.x, pt.y);
                if (d < closestDist)
                {
                    closestDist = d;
                    closestHit = pt;
                }
            }
        }

        this.rayGfx.clear();

        if (closestHit)
        {
            //  Blocked! Draw solid sightline to the hit point, dashed/faint beyond
            this.rayGfx.lineStyle(3, 0xff5555, 0.95);
            this.rayGfx.lineBetween(this.guard.x, this.guard.y, closestHit.x, closestHit.y);
            this.rayGfx.lineStyle(1, 0xff5555, 0.25);
            this.rayGfx.lineBetween(closestHit.x, closestHit.y, this.target.x, this.target.y);
            this.rayGfx.fillStyle(0xffee44, 1);
            this.rayGfx.fillCircle(closestHit.x, closestHit.y, 7);

            this.status.setText('LINE OF SIGHT: BLOCKED BY WALL  —  Move pointer to test visibility');
            this.status.setColor('#ff8888');
        }
        else
        {
            //  Clear line of sight!
            this.rayGfx.lineStyle(3, 0x55ff88, 0.95);
            this.rayGfx.lineBetween(this.guard.x, this.guard.y, this.target.x, this.target.y);

            this.status.setText('LINE OF SIGHT: CLEAR! TARGET SPOTTED  —  Move pointer to hide behind walls');
            this.status.setColor('#66ffaa');
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e26',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
