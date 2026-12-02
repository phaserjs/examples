class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.image('arrow', 'assets/sprites/arrow.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Pointer Swipe Direction & Velocity Detector', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.arrow = this.add.sprite(400, 300, 'arrow').setScale(2.2);
        this.trail = this.add.graphics();

        this.resultText = this.add.text(400, 495, 'Swipe anywhere with mouse or touch!', {
            fontFamily: 'monospace',
            fontSize: '18px',
            color: '#ffee88'
        }).setOrigin(0.5);

        this.add.text(400, 545, 'Measures downTime -> upTime duration, drag distance, and cardinal direction', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#bbccff'
        }).setOrigin(0.5);

        //  Draw an initial example swipe vector across the canvas
        this.drawSwipeVector(220, 360, 580, 240);

        this.input.on('pointerup', (pointer) =>
        {
            const dx = pointer.upX - pointer.downX;
            const dy = pointer.upY - pointer.downY;
            const dist = Math.hypot(dx, dy);
            const elapsed = Math.max(1, pointer.upTime - pointer.downTime);

            if (dist < 35)
            {
                this.resultText.setText('Too short — swipe at least 35px!');
                return;
            }

            const speed = Math.round((dist / elapsed) * 1000);
            const angle = Math.atan2(dy, dx);
            let dir;

            if (Math.abs(dx) > Math.abs(dy))
            {
                dir = dx > 0 ? 'RIGHT' : 'LEFT';
            }
            else
            {
                dir = dy > 0 ? 'DOWN' : 'UP';
            }

            this.drawSwipeVector(pointer.downX, pointer.downY, pointer.upX, pointer.upY);
            this.arrow.setRotation(angle);

            this.tweens.add({
                targets: this.arrow,
                scale: { from: 2.8, to: 2.2 },
                duration: 220,
                ease: 'Back.easeOut'
            });

            this.resultText.setText(`SWIPE ${dir}  |  Dist: ${Math.round(dist)}px  |  Speed: ${speed} px/s`);
        });
    }

    drawSwipeVector (x1, y1, x2, y2)
    {
        this.trail.clear();
        this.trail.lineStyle(4, 0x55eeff, 0.8);
        this.trail.lineBetween(x1, y1, x2, y2);
        this.trail.fillStyle(0x55ff99, 1);
        this.trail.fillCircle(x1, y1, 8);
        this.trail.fillStyle(0xff5577, 1);
        this.trail.fillCircle(x2, y2, 10);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120820',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
