import {
    Factory,
    inject,
    bindable
} from 'aurelia-framework';
import {
    EventAggregator
} from 'aurelia-event-aggregator';

const INITIAL_STRENGTH = 5;
const MAX_STRENGTH = 11;
const SIDE_LENGTH = 11;
const BOARD_SIZE = 77;
const GAP_SIZE = 0.5;
const MAX_FRUIT = 90;
const MAX_FRUIT_ENERGY = 5;
const DIRECTIONS = {
    up: [0, -1],
    right: [1, 0],
    down: [0, 1],
    left: [-1, 0]
};
const NEIGHBOURS = [
    [1, 0],  //right
    [0, 1],  //down
    [-1, 0], //left
    [0, -1], //up
];

class Piece {
    constructor(x, y, strength) {
        this._x = x;
        this._y = y;
        this._strength = strength;
        this._moving = false;
        this._marked = false;
    }
    get x() { return this._x; }
    get y() { return this._y; }
    set strength(f) { this._strength = f; }
    get strength() { return this._strength; }
    get zIndex() { return MAX_STRENGTH - this._strength; }
    get size() { return (this._strength * 70 / 11 + 30) / 100; } // 0.3 ~ 1.0
    set marked(val) { this._marked = val; }
    get marked() { return this._marked; }
    get moving() { return this._moving; }
    get dead() { return this._dead; }
    set dead(dead) { this._dead = true; }
    deltaLimit(val, d) { return Math.min(Math.max(val + d, 0), SIDE_LENGTH - 1); }
    move(dx, dy) {
        this._moving = true;
        this._x = this.deltaLimit(this._x, dx);
        this._y = this.deltaLimit(this._y, dy);
        this.strengthen(2);
        setTimeout(() => { this._moving = false; }, 200);
    }
    strengthen(f) {
        this._strength = Math.min(this._strength + f, MAX_STRENGTH);
    }
    weaken() {
        this._strength = Math.max(this._strength - 1, 0);
        this._dead = this._strength == 0;
    }
}

class Lemon {
    constructor(x, y, energy) {
        this._x = x;
        this._y = y;
        this._energy = energy || Math.ceil(MAX_FRUIT_ENERGY * Math.random());
        this._consumed = false;
    }
    get x() { return this._x; }
    get y() { return this._y; }
    get energy() { return this._energy; }
    get consumed() { return this._consumed; }
    set consumed(val) { this._consumed = val; }
    get size() { return 0.5; } // smaller than pieces
    get zIndex() { return MAX_STRENGTH + 1; } // always on top
}

@inject(EventAggregator, Factory.of(Piece), Factory.of(Lemon))
export class GopixCustomElement {

    constructor(eventAggregator, pieceFactory, lemonFactory) {

        this._ea = eventAggregator;
        this._pf = pieceFactory;
        this._lf = lemonFactory;

        this.gameOn = false;
        this.players = [];
        this.lemons = [];
        this.sideLength = SIDE_LENGTH;
        this.gapSize = GAP_SIZE;
        this.boardSize = BOARD_SIZE;
        this.maxStrength = MAX_STRENGTH;
        this.offsetSize = ((BOARD_SIZE + GAP_SIZE) / SIDE_LENGTH);
        this.pieceSize = this.offsetSize - GAP_SIZE;

        this._ea.subscribe('keyPressed', response => {
            if (this.gameOn) {
                let player = this.players[this.toplay];
                let opponent = this.players[this.opponent];
                player.setDirection(response);
                player.setMoveablePieces();
                player.freePieces.forEach(p => {
                    player.addCopy(this._pf(p.x, p.y, p.strength));
                });
                player.move();
                player.mergeCopies();
                player.weaken();
                player.battle(opponent.pieces);
                // Check for lemon consumption
                player.consumeLemons(this.lemons);
                this.players.forEach((pl, i, players) => {
                    pl.killSeparatedPieces();
                    pl.removeDeadPieces();
                });
                // Remove consumed lemons
                this.removeConsumedLemons();
                if (opponent.totalStrength() == 0) {
                    this.gameOn = false;
                    this._ea.publish('game', {
                        'type': 'win',
                        'player': player.name
                    });
                } else {
                    this.switchSides();
                }
                // Add new lemons periodically
                this.addFruit();
            }
        });

        this._ea.subscribe('game', response => {
            switch (response.type) {
                case 'start':
                    this.reset();
                    this.gameOn = true;
                    break;
                default:

            }
        });

    }

    player(id, name) {
        return {
            name: name,
            id: id,
            deltaXY: [],
            pieces: [],
            copies: [],
            freePieces: [],
            addCopy(piece) {
                this.copies.push(piece);
            },
            addPiece(piece) {
                this.pieces.push(piece);
            },
            battle(hisPieces) {
                this.freePieces.forEach(myPiece => {
                    hisPieces.forEach(hisPiece => {
                        if (myPiece.x == hisPiece.x && myPiece.y == hisPiece.y) {
                            if (myPiece.strength > hisPiece.strength) {
                                myPiece.strengthen(hisPiece.strength);
                                hisPiece.strength = 0;
                            } else {
                                // hisPiece.strengthen(myPiece.strength); // todo maybe not?
                                myPiece.strength = 0;
                            }
                        }
                    });
                });
            },
            consumeLemons(lemons) {
                this.freePieces.forEach(piece => {
                    lemons.forEach(lemon => {
                        if (piece.x == lemon.x && piece.y == lemon.y && !lemon.consumed) {
                            piece.strengthen(lemon.energy);
                            lemon.consumed = true;
                        }
                    });
                });
            },
            findFreePiecesRight() {
                let freePieces = [];
                let thisPiece = {};
                // sort by row Asc, col Asc    
                this.pieces.sort((a, b) => {
                    let rowDiff = a.y - b.y;
                    let colDiff = b.x - a.x;
                    return rowDiff || colDiff;
                });
                thisPiece = { x: SIDE_LENGTH, y: -1 }; // dummy first
                // find pieces not blocked
                this.pieces.forEach(piece => {
                    // is it on a new row, not against the border
                    if (piece.y > thisPiece.y && piece.x < SIDE_LENGTH - 1) {
                        freePieces.push(piece);
                        thisPiece = piece;
                    } else {
                        // is it on the same row after an empty space
                        if (piece.x < thisPiece.x - 1) {
                            freePieces.push(piece);
                        }
                        thisPiece = piece;
                    }
                });
                this.freePieces = freePieces;
            },
            findFreePiecesLeft() {
                let freePieces = [];
                let thisPiece = {};
                // sort by row Asc, col Asc
                this.pieces.sort((a, b) => {
                    let rowDiff = a.y - b.y;
                    let colDiff = a.x - b.x;
                    return rowDiff || colDiff;
                });
                thisPiece = { x: -1, y: -1 }; // dummy first
                this.pieces.forEach(piece => {
                    if (piece.y > thisPiece.y && piece.x > 0) {
                        freePieces.push(piece);
                        thisPiece = piece;
                    } else {
                        if (piece.x > thisPiece.x + 1) {
                            freePieces.push(piece);
                        }
                        thisPiece = piece;
                    }
                });
                this.freePieces = freePieces;
            },
            findFreePiecesDown() {
                let freePieces = [];
                let thisPiece = {};
                // sort by row Asc, col Asc    
                this.pieces.sort((a, b) => {
                    let colDiff = a.x - b.x;
                    let rowDiff = b.y - a.y;
                    return colDiff || rowDiff;
                });
                thisPiece = { x: -1, y: SIDE_LENGTH }; // dummy first
                this.pieces.forEach(piece => {
                    if (piece.x > thisPiece.x && piece.y < SIDE_LENGTH - 1) {
                        freePieces.push(piece);
                        thisPiece = piece;
                    } else {
                        if (piece.y < thisPiece.y - 1) {
                            freePieces.push(piece);
                        }
                        thisPiece = piece;
                    }
                });
                this.freePieces = freePieces;
            },
            findFreePiecesUp() {
                let freePieces = [];
                let thisPiece = {};
                // sort by row Asc, col Asc    
                this.pieces.sort((a, b) => {
                    let colDiff = a.x - b.x;
                    let rowDiff = a.y - b.y;
                    return colDiff || rowDiff;
                });
                thisPiece = { x: -1, y: -1 }; // dummy first
                this.pieces.forEach(piece => {
                    if (piece.x > thisPiece.x && piece.y > 0) {
                        freePieces.push(piece);
                        thisPiece = piece;
                    } else {
                        if (piece.y > thisPiece.y + 1) {
                            freePieces.push(piece);
                        }
                        thisPiece = piece;
                    }
                });
                this.freePieces = freePieces;
            },
            findAreas() {
                this.pieces.forEach(piece => { piece.marked = false; });
                let areas = [];
                this.pieces.forEach(piece => {
                    if (!piece.marked && piece.strength) {
                        let area = this.markAllAdjacent(piece);
                        areas.push(area);
                    }
                });
                return areas;
            },
            killSmallestAreas(areas) {
                areas.sort((a, b) => {
                    return this.totalStrength(a) - this.totalStrength(b);
                });
                areas.pop();
                areas.forEach(area => {
                    area.forEach(piece => { piece.strength = 0; });
                });
            },
            killSeparatedPieces() {
                let areas = this.findAreas();
                if (areas.length > 1) {
                    this.killSmallestAreas(areas);
                }
            },
            markAllAdjacent(thisPiece) {
                let adjacentPieces = [];
                thisPiece.marked = true;
                adjacentPieces.push(thisPiece);
                NEIGHBOURS.forEach(neighbour => {
                    let x = thisPiece.x + neighbour[0];
                    let y = thisPiece.y + neighbour[1];
                    this.pieces.forEach(piece => {
                        if (piece.x == x && piece.y == y && !piece.marked && piece.strength) {
                            adjacentPieces = adjacentPieces.concat(this.markAllAdjacent(piece));
                        }
                    });
                });
                return adjacentPieces;
            },
            setMoveablePieces() { // not self blocked in moving direction
                switch (this.direction) {
                    case 'right':
                        this.findFreePiecesRight();
                        break;
                    case 'down':
                        this.findFreePiecesDown();
                        break;
                    case 'left':
                        this.findFreePiecesLeft();
                        break;
                    case 'up':
                        this.findFreePiecesUp();
                        break;
                }
            },
            totalStrength(pcs) {
                let pieces = pcs || this.pieces;
                let strength = 0;
                pieces.forEach(piece => { strength += piece.strength; });
                return strength;
            },
            mergeCopies() {
                this.pieces = this.pieces.concat(this.copies);
                this.copies = [];
            },
            move() {
                let moveCount = 0;
                this.freePieces.forEach(piece => {
                    piece.move(...this.deltaXY);
                });
            },
            removeDeadPieces() {
                let isDead = (piece) => {
                    return !piece.strength;
                };
                let deadPieces = this.pieces.filter(isDead);
                deadPieces.forEach((piece, i, pieces) => {
                    window.setTimeout(() => {
                        this.pieces.splice(this.pieces.indexOf(piece), 1);
                    }, 300);
                });
            },
            setDirection(direction) {
                this.direction = direction;
                this.deltaXY = DIRECTIONS[direction];
            },
            weaken() {
                this.pieces.forEach(piece => { piece.weaken(); });
            }
        };
    }

    switchSides() {
        [this.opponent, this.toplay] = [this.toplay, this.opponent];
        this._ea.publish('player', this.players[this.toplay].name);
    }

    isPositionEmpty(x, y) {
        // Check if position is occupied by any piece
        for (let player of this.players) {
            for (let piece of player.pieces) {
                if (piece.x === x && piece.y === y) {
                    return false;
                }
            }
        }
        // Check if position is occupied by any lemon
        for (let lemon of this.lemons) {
            if (lemon.x === x && lemon.y === y && !lemon.consumed) {
                return false;
            }
        }
        return true;
    }

    addFruit() {
        let activeLemonCount = this.lemons.filter(l => !l.consumed).length;

        // Only add fruit occasionally and if we're under the limit
        if (activeLemonCount < MAX_FRUIT && Math.random() < 0.6) { // 60% chance per turn
            let attempts = 0;
            let maxAttempts = 10; // Prevent infinite loop

            while (attempts < maxAttempts) {
                let x = Math.floor(SIDE_LENGTH * Math.random());
                let y = Math.floor(SIDE_LENGTH * Math.random());

                if (this.isPositionEmpty(x, y)) {
                    this.lemons.push(this._lf(x, y));
                    break;
                }
                attempts++;
            }
        }
    }

    removeConsumedLemons() {
        // Remove consumed lemons individually to preserve array reference
        for (let i = this.lemons.length - 1; i >= 0; i--) {
            if (this.lemons[i].consumed)
                this.lemons.splice(i, 1);
        }
    }

    // setup the players
    reset() {
        this.gameOn = false;
        this.players = [];
        this.lemons = [];
        this.players.push(this.player(0, 'white'));
        this.players.push(this.player(1, 'black'));
        this.players[0].addPiece(this._pf(3, 3, 5));
        this.players[1].addPiece(this._pf(7, 7, 5));
        this.toplay = 0;
        this.opponent = 1;
    }

    attached() {
        this.reset();
    }
}
