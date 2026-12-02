class Example extends Phaser.Scene
{
    create ()
    {
        //  A world for the Camera to scroll over.
        const world = this.add.graphics();

        for (let i = 0; i < 400; i++)
        {
            const x = Phaser.Math.Between(-200, 3200);
            const y = Phaser.Math.Between(-200, 2400);

            world.fillStyle(Phaser.Display.Color.HSVToRGB(Math.random(), 0.5, 0.45).color);
            world.fillCircle(x, y, Phaser.Math.Between(8, 40));
        }

        //  A HUD, which is a Container with a scroll factor of 0, so it stays where it is
        //  on the screen. The Container has a filter of its own, which is the shadow.
        const hud = this.add.container(0, 0).setScrollFactor(0);

        hud.enableFilters();
        hud.filters.internal.addShadow(4, 6, 0.01, 1, 0x000000, 6, 0.8);

        const panel = this.add.rectangle(400, 70, 520, 90, 0x1b2440).setRounded(20).setStrokeStyle(3, 0x4cc9f0);

        //  The things in the HUD have filters as well. Each is drawn to a texture,
        //  and the texture is drawn where the object would have been.
        const ring = this.add.graphics();

        ring.lineStyle(8, 0xffd60a);
        ring.strokeCircle(210, 70, 26);
        ring.enableFilters();
        ring.filters.internal.addGlow(0xffd60a, 4, 0, 1, false, 8, 8);

        const star = this.add.star(400, 70, 5, 14, 30, 0xf72585);

        star.enableFilters();
        star.filters.internal.addGlow(0xf72585, 4, 0, 1, false, 8, 8);

        const bar = this.add.graphics();

        bar.fillLinearGradient(520, 0, 620, 0, [ 0x38b000, 0x80ffdb ]);
        bar.fillRoundedRect(520, 58, 100, 24, 12);
        bar.enableFilters();
        bar.filters.internal.addGlow(0x80ffdb, 3, 0, 1, false, 8, 8);

        hud.add([ panel, ring, star, bar ]);

        //  These thin white lines aren't in the Container and have no filter.
        //  They mark where the ring, the star and the bar should be.
        const marks = this.add.graphics().setScrollFactor(0);

        marks.lineStyle(1, 0xffffff, 0.8);
        marks.strokeCircle(210, 70, 40);
        marks.strokeCircle(400, 70, 40);
        marks.strokeRoundedRect(510, 48, 120, 44, 16);

        this.add.text(400, 150, 'A Container with a filter and a scroll factor of 0,\nholding objects with filters of their own', { font: '16px Courier', fill: '#ffffff', align: 'center' }).setOrigin(0.5, 0).setScrollFactor(0);
    }

    update (time)
    {
        const camera = this.cameras.main;

        camera.scrollX = 1500 + Math.cos(time / 3000) * 1300;
        camera.scrollY = 1100 + Math.sin(time / 2000) * 900;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#10141f',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
