import { TILE_SIZE, DIR_VECTORS, OPPOSITE, DIR_PRIORITY } from './directions.js';

//  Row 6 in sprites32.png: eyes-only frames for eaten ghosts returning home
const EYE_FRAMES = {
    right: 66,
    down: 68,
    left: 70,
    up: 72
};

//  Ghost implements the classic Namco ghost state machine:
//  house -> exiting -> scatter / chase <-> frightened -> eaten (eyes) -> entering -> exiting.

export default class Ghost
{
    constructor (scene, maze, config)
    {
        this.scene = scene;
        this.maze = maze;
        this.name = config.name;
        this.scatterTarget = config.scatterTarget;
        this.startX = config.startX;
        this.startY = config.startY;
        this.startInHouse = config.startInHouse;
        this.releaseDelay = config.releaseDelay;
        this.releaseDots = config.releaseDots;

        this.sprite = scene.add.sprite(this.startX, this.startY, 'sprites').setDepth(6);

        this.mode = 'house';
        this.dir = 'left';
        this.lastTileKey = '';
        this.bobDir = 1;
        this.frightened = false;

        this.reset();
    }

    reset ()
    {
        this.sprite.setPosition(this.startX, this.startY);
        this.sprite.setVisible(true);
        this.frightened = false;
        this.lastTileKey = '';
        this.bobDir = this.name === 'pinky' ? 1 : -1;

        if (this.startInHouse)
        {
            this.mode = 'house';
            this.dir = 'up';
        }
        else
        {
            this.mode = this.scene.globalGhostMode;
            this.dir = 'left';
        }

        this.updateVisual();
    }

    setFrightened (enabled)
    {
        if (this.mode === 'eaten' || this.mode === 'entering')
        {
            return;
        }

        if (enabled)
        {
            this.frightened = true;

            if (this.mode === 'scatter' || this.mode === 'chase')
            {
                this.reverseDirection();
            }
        }
        else
        {
            this.frightened = false;
        }

        this.updateVisual();
    }

    setEaten ()
    {
        this.frightened = false;
        this.mode = 'eaten';
        this.lastTileKey = '';
        this.updateVisual();
    }

    reverseDirection ()
    {
        if (this.mode === 'scatter' || this.mode === 'chase')
        {
            this.dir = OPPOSITE[this.dir];
            this.lastTileKey = '';
            this.updateVisual();
        }
    }

    getSpeed ()
    {
        const base = this.scene.baseSpeed;

        if (this.mode === 'eaten' || this.mode === 'entering')
        {
            return base * 1.9;
        }

        if (this.mode === 'house' || this.mode === 'exiting')
        {
            return base * 0.55;
        }

        //  Ghosts slow down inside the side warp tunnels
        const tx = Math.floor(this.sprite.x / TILE_SIZE);
        const ty = Math.floor(this.sprite.y / TILE_SIZE);

        if (ty === 17 && (tx <= 5 || tx >= 22))
        {
            return base * 0.5;
        }

        if (this.frightened)
        {
            return base * 0.58;
        }

        return base * 0.92;
    }

    update (dt, elapsedMs, dotsEaten)
    {
        const step = this.getSpeed() * dt;

        if (this.mode === 'house')
        {
            //  Bob gently inside the ghost house until timer or dot-count release fires
            this.sprite.y += this.bobDir * step * 0.7;

            if (this.sprite.y < 272)
            {
                this.sprite.y = 272;
                this.bobDir = 1;
                this.dir = 'down';
            }
            else if (this.sprite.y > 288)
            {
                this.sprite.y = 288;
                this.bobDir = -1;
                this.dir = 'up';
            }

            if (elapsedMs >= this.releaseDelay || dotsEaten >= this.releaseDots)
            {
                this.mode = 'exiting';
            }

            this.updateVisual();
            return;
        }

        if (this.mode === 'exiting')
        {
            //  Align horizontally to gate center (x = 224), then rise to corridor row 14 (y = 232)
            if (Math.abs(this.sprite.x - 224) > step)
            {
                const dx = Math.sign(224 - this.sprite.x);
                this.sprite.x += dx * step;
                this.dir = dx < 0 ? 'left' : 'right';
            }
            else
            {
                this.sprite.x = 224;
                this.dir = 'up';
                this.sprite.y -= step;

                if (this.sprite.y <= 232)
                {
                    this.sprite.y = 232;
                    this.mode = this.scene.globalGhostMode;
                    this.dir = 'left';
                    this.lastTileKey = '';
                }
            }

            this.updateVisual();
            return;
        }

        if (this.mode === 'entering')
        {
            //  Slide back into the ghost house and immediately regenerate
            this.sprite.x = 224;
            this.dir = 'down';
            this.sprite.y += step;

            if (this.sprite.y >= 280)
            {
                this.sprite.y = 280;
                this.frightened = false;
                this.mode = 'exiting';
            }

            this.updateVisual();
            return;
        }

        //  Active maze navigation (sub-stepped <= 4px so fast eyes never skip a tile center)
        let remaining = step;

        while (remaining > 0 && (this.mode === 'scatter' || this.mode === 'chase' || this.mode === 'eaten'))
        {
            const subStep = Math.min(remaining, 4);
            this.moveInMaze(subStep);
            remaining -= subStep;
        }

        this.updateVisual();
    }

    moveInMaze (step)
    {
        const vec = DIR_VECTORS[this.dir];
        const prevX = this.sprite.x;
        const prevY = this.sprite.y;
        const nextX = prevX + (vec.x * step);
        const nextY = prevY + (vec.y * step);

        //  When eaten eyes reach the gate entrance above row 15, drop straight inside
        if (this.mode === 'eaten' && Math.abs(this.sprite.y - 232) < 4)
        {
            const crossedGate = (prevX <= 224 && nextX >= 224) || (prevX >= 224 && nextX <= 224);

            if (crossedGate || Math.abs(nextX - 224) <= step)
            {
                this.sprite.setPosition(224, 232);
                this.mode = 'entering';
                return;
            }
        }

        const tx = Math.floor(prevX / TILE_SIZE);
        const ty = Math.floor(prevY / TILE_SIZE);
        const cx = (tx * TILE_SIZE) + 8;
        const cy = (ty * TILE_SIZE) + 8;

        const crossedCenterX = vec.x !== 0 && ((prevX <= cx && nextX >= cx) || (prevX >= cx && nextX <= cx));
        const crossedCenterY = vec.y !== 0 && ((prevY <= cy && nextY >= cy) || (prevY >= cy && nextY <= cy));

        if (crossedCenterX || crossedCenterY)
        {
            const tileKey = tx + ',' + ty;

            if (tileKey !== this.lastTileKey && tx >= 0 && tx < 28)
            {
                this.lastTileKey = tileKey;

                const distToCenter = Math.abs(cx - prevX) + Math.abs(cy - prevY);
                const remainder = Math.max(0, step - distToCenter);

                this.sprite.setPosition(cx, cy);
                this.dir = this.chooseDirection(tx, ty);

                const newVec = DIR_VECTORS[this.dir];
                this.sprite.x += newVec.x * remainder;
                this.sprite.y += newVec.y * remainder;
                this.wrapTunnel();
                return;
            }
        }

        this.sprite.setPosition(nextX, nextY);
        this.wrapTunnel();
    }

    chooseDirection (tx, ty)
    {
        const reverse = OPPOSITE[this.dir];
        const noUpTile = this.maze.isNoUpTile(tx, ty);
        const valid = [];

        for (const d of DIR_PRIORITY)
        {
            //  Ghosts never reverse direction spontaneously at intersections
            if (d === reverse)
            {
                continue;
            }

            //  Arcade rule: ghosts cannot turn upward on the 4 special red-zone tiles unless eaten
            if (d === 'up' && noUpTile && this.mode !== 'eaten' && !this.frightened)
            {
                continue;
            }

            const v = DIR_VECTORS[d];

            if (this.maze.isWalkable(tx + v.x, ty + v.y, false))
            {
                valid.push(d);
            }
        }

        if (valid.length === 0)
        {
            return reverse;
        }

        //  Frightened ghosts wander randomly at intersections
        if (this.frightened && this.mode !== 'eaten')
        {
            return Phaser.Utils.Array.GetRandom(valid);
        }

        //  Pick the valid turn whose adjacent tile minimizes Euclidean distance to target
        const target = this.getTargetTile();
        let bestDir = valid[0];
        let bestDistSq = Infinity;

        for (const d of valid)
        {
            const v = DIR_VECTORS[d];
            const nx = tx + v.x;
            const ny = ty + v.y;
            const distSq = ((nx - target.x) ** 2) + ((ny - target.y) ** 2);

            if (distSq < bestDistSq)
            {
                bestDistSq = distSq;
                bestDir = d;
            }
        }

        return bestDir;
    }

    getTargetTile ()
    {
        if (this.mode === 'eaten')
        {
            return { x: 13.5, y: 14 };
        }

        if (this.scene.globalGhostMode === 'scatter')
        {
            return this.scatterTarget;
        }

        const pac = this.scene.pacman.getTile();
        const pacVec = DIR_VECTORS[this.scene.pacman.dir] || { x: -1, y: 0 };

        if (this.name === 'blinky')
        {
            //  Blinky directly targets Pac-Man's current tile
            return { x: pac.x, y: pac.y };
        }

        if (this.name === 'pinky')
        {
            //  Pinky ambushes 4 tiles ahead of Pac-Man's facing direction
            return { x: pac.x + (pacVec.x * 4), y: pac.y + (pacVec.y * 4) };
        }

        if (this.name === 'inky')
        {
            //  Inky flanks by doubling the vector from Blinky through 2 tiles ahead of Pac-Man
            const pivotX = pac.x + (pacVec.x * 2);
            const pivotY = pac.y + (pacVec.y * 2);
            const blinky = this.scene.ghosts[0];
            const bx = Math.floor(blinky.sprite.x / TILE_SIZE);
            const by = Math.floor(blinky.sprite.y / TILE_SIZE);

            return { x: (pivotX * 2) - bx, y: (pivotY * 2) - by };
        }

        //  Clyde chases until within 8 tiles, then retreats to his bottom-left scatter corner
        const gx = Math.floor(this.sprite.x / TILE_SIZE);
        const gy = Math.floor(this.sprite.y / TILE_SIZE);
        const distSq = ((gx - pac.x) ** 2) + ((gy - pac.y) ** 2);

        return distSq > 64 ? { x: pac.x, y: pac.y } : this.scatterTarget;
    }

    wrapTunnel ()
    {
        if (this.sprite.x < -8)
        {
            this.sprite.x = 456;
            this.lastTileKey = '';
        }
        else if (this.sprite.x > 456)
        {
            this.sprite.x = -8;
            this.lastTileKey = '';
        }
    }

    updateVisual ()
    {
        if (this.mode === 'eaten' || this.mode === 'entering')
        {
            this.sprite.anims.stop();
            this.sprite.setFrame(EYE_FRAMES[this.dir]);
            return;
        }

        if (this.frightened)
        {
            const remaining = this.scene.frightenedUntil - this.scene.time.now;
            const key = remaining < 2200 ? 'ghost-flash' : 'ghost-fright';

            if (this.sprite.anims.currentAnim?.key !== key)
            {
                this.sprite.play(key);
            }

            return;
        }

        const key = this.name + '-' + this.dir;

        if (this.sprite.anims.currentAnim?.key !== key)
        {
            this.sprite.play(key);
        }
    }
}
