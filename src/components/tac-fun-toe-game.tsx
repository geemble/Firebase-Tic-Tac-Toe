
"use client";

import { useState, useEffect } from "react";
import { X, RefreshCw, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { calculateWinner, type SquareValue } from "@/lib/game-logic";
import { IconO } from "@/components/icons";
import { cn } from "@/lib/utils";

// --- Sub-components ---

function Square({ value, onClick, isWinning }: { value: SquareValue; onClick: () => void; isWinning: boolean }) {
  const PlayerIcon = value === 'X' ? X : IconO;

  return (
    <div
      className={cn(
        "flex items-center justify-center rounded-lg aspect-square transition-all duration-300 transform",
        isWinning ? "bg-accent/30 scale-105" : "bg-card shadow-sm hover:shadow-md"
      )}
    >
      <Button
        variant="ghost"
        onClick={onClick}
        className="w-full h-full rounded-lg"
        aria-label={`Square ${value || 'empty'}`}
        disabled={!!value}
      >
        {value && (
          <PlayerIcon
            className={cn(
              "h-24 w-24 md:h-32 md:w-32 animate-in fade-in zoom-in-75 duration-300",
              value === 'X' ? 'text-primary' : 'text-foreground'
            )}
          />
        )}
      </Button>
    </div>
  );
}

function StatusDisplay({ winner, isXNext }: { winner: 'X' | 'O' | 'draw' | null; isXNext: boolean }) {
  let message;
  if (winner === 'draw') message = "It's a draw!";
  else if (winner) message = `Player ${winner} wins!`;
  else message = `Player ${isXNext ? 'X' : 'O'}'s Turn`;

  return (
    <div className="h-14 text-center flex flex-col items-center justify-center">
      <p className="text-2xl font-semibold h-7 flex items-center gap-2">
        {winner && winner !== 'draw' && <Trophy className="inline-block h-6 w-6 text-amber-400" />}
        {message}
      </p>
    </div>
  );
}

// --- Main Game Component ---

export default function TacFunToeGame() {
  const [board, setBoard] = useState<SquareValue[]>(Array(9).fill(null));
  const [isXNext, setIsXNext] = useState(true);
  const [scores, setScores] = useState({ X: 0, O: 0 });
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    try {
      const savedBoard = localStorage.getItem("tacfuntoe_board");
      const savedIsXNext = localStorage.getItem("tacfuntoe_isXNext");
      const savedScores = localStorage.getItem("tacfuntoe_scores");

      if (savedBoard) setBoard(JSON.parse(savedBoard));
      if (savedIsXNext) setIsXNext(JSON.parse(savedIsXNext));
      if (savedScores) setScores(JSON.parse(savedScores));
    } catch (e) {
      console.error("Failed to parse from localStorage", e);
    }
  }, []);

  useEffect(() => {
    if (isClient) {
      localStorage.setItem("tacfuntoe_board", JSON.stringify(board));
      localStorage.setItem("tacfuntoe_isXNext", JSON.stringify(isXNext));
      localStorage.setItem("tacfuntoe_scores", JSON.stringify(scores));
    }
  }, [board, isXNext, scores, isClient]);

  const winnerInfo = calculateWinner(board);
  const winner = winnerInfo?.winner ?? null;
  const winningLine = winnerInfo?.line;

  const handleSquareClick = (i: number) => {
    if (board[i] || winner) return;

    const newBoard = [...board];
    newBoard[i] = isXNext ? 'X' : 'O';
    setBoard(newBoard);

    const newWinnerInfo = calculateWinner(newBoard);
    if (newWinnerInfo?.winner && newWinnerInfo.winner !== 'draw') {
      setScores((prevScores) => ({
        ...prevScores,
        [newWinnerInfo.winner!]: prevScores[newWinnerInfo.winner!] + 1,
      }));
    }

    setIsXNext(!isXNext);
  };

  const handlePlayAgain = () => {
    setBoard(Array(9).fill(null));
    setIsXNext(true);
  };

  const handleResetGame = () => {
    handlePlayAgain();
    setScores({ X: 0, O: 0 });
    if (isClient) {
      localStorage.removeItem("tacfuntoe_board");
      localStorage.removeItem("tacfuntoe_isXNext");
      localStorage.removeItem("tacfuntoe_scores");
    }
  };

  if (!isClient) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <h1 className="text-5xl font-bold text-primary tracking-tighter font-headline">TacFunToe</h1>
        <p className="mt-4 text-muted-foreground">Loading Game...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 space-y-6">
      <header className="text-center">
        <h1 className="text-5xl font-bold text-primary tracking-tighter font-headline">TacFunToe</h1>
      </header>

      <main className="flex flex-col items-center w-full max-w-md gap-6">
        <Card className="w-full">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-lg font-medium text-muted-foreground">Scoreboard</CardTitle>
            <Button onClick={handleResetGame} variant="ghost" size="sm">
              <RefreshCw className="mr-2 h-4 w-4" />
              Reset
            </Button>
          </CardHeader>
          <CardContent className="flex justify-around items-center">
            <div className="text-center">
              <p className="text-4xl font-bold text-primary">{scores.X}</p>
              <p className="font-medium">Player X</p>
            </div>
            <div className="text-center">
              <p className="text-4xl font-bold text-foreground">{scores.O}</p>
              <p className="font-medium">Player O</p>
            </div>
          </CardContent>
        </Card>

        <Card className="w-full max-w-xs sm:max-w-sm md:max-w-md p-2 bg-slate-300">
          <CardContent className="p-0">
            <div className="grid grid-cols-3 gap-2">
              {board.map((square, i) => (
                <Square
                  key={i}
                  value={square}
                  onClick={() => handleSquareClick(i)}
                  isWinning={winningLine?.includes(i) ?? false}
                />
              ))}
            </div>
          </CardContent>
        </Card>

        <StatusDisplay winner={winner} isXNext={isXNext} />
      </main>

      <AlertDialog open={!!winner} onOpenChange={(open) => !open && handlePlayAgain()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-center text-3xl">
              {winner === 'draw' ? "It's a Draw!" : `Player ${winner} Wins!`}
            </AlertDialogTitle>
          </AlertDialogHeader>
          {winner && winner !== 'draw' && (
            <div className="flex justify-center items-center p-4">
              <Trophy className="h-24 w-24 text-amber-400 animate-in fade-in zoom-in-50 duration-500" />
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogAction onClick={handlePlayAgain} className="w-full">
              Play Again
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
