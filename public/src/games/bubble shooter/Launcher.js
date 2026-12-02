import { BUBBLE_COLORS, BUBBLE_RADIUS } from './HexGrid.js';

//  Launcher manages the rotating cannon base, dotted ricochet aim trajectory,
//  current/next bubble queue (with instant swap), and sub-stepped projectile flight.

export default class Launcher
{
    constructor (scene, grid, x, y)
    {
        this.scene = scene;
        this.grid = grid;
        this.x = x;
        this.y = y;

        this.aimAngle = -Math.PI / 2;
        this.currentColor = 0;
        this.nextColor = 1;
        this.projectile = null;
        this.isLocked = false;

        //  Graphics layers for the dotted ricochet guide and rotating cannon pointer
        this.aimGfx = scene.add.graphics().setDepth(4);
        this.cannonGfx = scene.add.graphics().setDepth(9);

        //  Loaded bubble perched in the cannon + next bubble preview beside it
        this.loadedSprite = scene.add.image(x, y, BUBBLE_COLORS[0].key).setDepth(10);
        this.nextSprite = scene.add.image(x - 78, y + 10, BUBBLE_COLORS[1].key).setScale(0.75).setDepth(10);

        scene.add.bitmapText(x - 78, y + 36, 'arcade', 'NEXT', 10)
            .setOrigin(0.5)
            .setTint(0x99aacc)
            .setDepth(10);
    }

    resetQueue ()
    {
        if (this.projectile)
        {
            this.projectile.sprite.destroy();
            this.projectile = null;
        }

        this.isLocked = false;
        this.currentColor = this.pickValidColor();
        this.nextColor = this.pickValidColor();
        this.syncQueueSprites();
        this.redrawAim();
    }

    pickValidColor ()
    {
        const colors = this.grid.getRemainingColors();

        if (colors.length === 0)
        {
            return 0;
        }

        return Phaser.Utils.Array.GetRandom(colors);
    }

    syncQueueSprites ()
    {
        //  Ensure queued colors still exist on the board after a clear
        const valid = this.grid.getRemainingColors();

        if (valid.length > 0)
        {
            if (!valid.includes(this.currentColor))
            {
                this.currentColor = Phaser.Utils.Array.GetRandom(valid);
            }

            if (!valid.includes(this.nextColor))
            {
                this.nextColor = Phaser.Utils.Array.GetRandom(valid);
            }
        }

        this.loadedSprite.setTexture(BUBBLE_COLORS[this.currentColor].key).setVisible(!this.projectile);
        this.nextSprite.setTexture(BUBBLE_COLORS[this.nextColor].key);
    }

    swapColors ()
    {
        if (this.projectile || this.isLocked)
        {
            return;
        }

        const temp = this.currentColor;
        this.currentColor = this.nextColor;
        this.nextColor = temp;
        this.syncQueueSprites();
        this.redrawAim();
    }

    aimAt (worldX, worldY)
    {
        //  Clamp upward aim between -168 deg and -12 deg so shots always climb toward the grid
        let angle = Phaser.Math.Angle.Between(this.x, this.y, worldX, worldY);

        if (angle > 0)
        {
            angle = worldX < this.x ? -Math.PI + 0.2 : -0.2;
        }

        this.aimAngle = Phaser.Math.Clamp(angle, -Math.PI + 0.2, -0.2);
        this.redrawAim();
    }

    fire ()
    {
        if (this.projectile || this.isLocked)
        {
            return false;
        }

        const speed = 780;
        const spec = BUBBLE_COLORS[this.currentColor];
        const sprite = this.scene.add.image(this.x, this.y, spec.key).setDepth(11);

        this.projectile = {
            sprite,
            colorId: this.currentColor,
            vx: Math.cos(this.aimAngle) * speed,
            vy: Math.sin(this.aimAngle) * speed
        };

        this.loadedSprite.setVisible(false);
        this.aimGfx.clear();

        return true;
    }

    redrawAim ()
    {
        this.cannonGfx.clear();
        this.aimGfx.clear();

        //  Draw sleek rotating launcher ring & pointer arrow
        this.cannonGfx.lineStyle(3, 0x6688bb, 0.9);
        this.cannonGfx.strokeCircle(this.x, this.y, 28);

        const tipX = this.x + (Math.cos(this.aimAngle) * 44);
        const tipY = this.y + (Math.sin(this.aimAngle) * 44);
        this.cannonGfx.lineStyle(4, 0xffdd55, 1);
        this.cannonGfx.lineBetween(
            this.x + (Math.cos(this.aimAngle) * 24),
            this.y + (Math.sin(this.aimAngle) * 24),
            tipX,
            tipY
        );

        if (this.projectile || this.isLocked)
        {
            return;
        }

        //  Trace dotted bounce trajectory up to the first wall bounce and grid impact
        let rx = this.x;
        let ry = this.y;
        let dx = Math.cos(this.aimAngle) * 10;
        let dy = Math.sin(this.aimAngle) * 10;
        const minX = this.grid.left + BUBBLE_RADIUS;
        const maxX = this.grid.right - BUBBLE_RADIUS;

        const tint = BUBBLE_COLORS[this.currentColor].tint;
        this.aimGfx.fillStyle(tint, 0.72);

        for (let i = 0; i < 65; i++)
        {
            rx += dx;
            ry += dy;

            if (rx < minX)
            {
                rx = minX + (minX - rx);
                dx *= -1;
            }
            else if (rx > maxX)
            {
                rx = maxX - (rx - maxX);
                dx *= -1;
            }

            if (this.grid.checkCollision(rx, ry))
            {
                break;
            }

            if (i >= 4 && i % 2 === 0)
            {
                this.aimGfx.fillCircle(rx, ry, 3);
            }
        }
    }

    update (delta, onLanded)
    {
        if (!this.projectile)
        {
            return;
        }

        //  Sub-step projectile flight so high-speed shots never tunnel past a bubble
        const dt = Math.min(delta, 40) / 1000;
        const totalDist = Math.hypot(this.projectile.vx * dt, this.projectile.vy * dt);
        const steps = Math.max(1, Math.ceil(totalDist / 6));
        const stepDt = dt / steps;
        const minX = this.grid.left + BUBBLE_RADIUS;
        const maxX = this.grid.right - BUBBLE_RADIUS;

        for (let s = 0; s < steps; s++)
        {
            const nextX = this.projectile.sprite.x + (this.projectile.vx * stepDt);
            const nextY = this.projectile.sprite.y + (this.projectile.vy * stepDt);

            //  Reflect off the left and right chamber walls
            if (nextX <= minX)
            {
                this.projectile.sprite.x = minX;
                this.projectile.vx = Math.abs(this.projectile.vx);
            }
            else if (nextX >= maxX)
            {
                this.projectile.sprite.x = maxX;
                this.projectile.vx = -Math.abs(this.projectile.vx);
            }
            else
            {
                this.projectile.sprite.x = nextX;
            }

            this.projectile.sprite.y = nextY;

            if (this.grid.checkCollision(this.projectile.sprite.x, this.projectile.sprite.y))
            {
                const hitX = this.projectile.sprite.x;
                const hitY = this.projectile.sprite.y;
                const colorId = this.projectile.colorId;

                this.projectile.sprite.destroy();
                this.projectile = null;

                const result = this.grid.snapAndResolve(hitX, hitY, colorId);

                this.currentColor = this.nextColor;
                this.nextColor = this.pickValidColor();
                this.syncQueueSprites();
                this.redrawAim();

                if (onLanded)
                {
                    onLanded(result);
                }

                return;
            }
        }
    }
}
