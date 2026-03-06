import { BrowserRouter, Routes, Route, useParams, Navigate, useSearchParams } from 'react-router-dom';
import { Board } from './components/Board'
import { GameProvider, useGame } from './context/GameContext'
import { ActionPanel } from './components/ActionPanel'
import { PlayerInfo } from './components/PlayerInfo'
import { CardModal } from './components/CardModal'
import { SetupScreen } from './components/SetupScreen'
import { TradeModal } from './components/TradeModal'
import { JoinScreen } from './components/JoinScreen'
import { useEffect } from 'react';

// ===== Game Over Screen =====
const GameOverScreen = ({ isHost }: { isHost: boolean }) => (
  <div className="flex flex-col items-center justify-center h-screen bg-gray-900 text-white p-4 text-center">
    <div className="text-6xl mb-6">🏆</div>
    <h1 className="text-4xl font-bold mb-4 text-yellow-400">ゲーム終了</h1>
    <p className="text-gray-400 mb-8">
      {isHost ? 'ゲームを終了しました。' : 'ホストがゲームを終了しました。'}
    </p>
    <a
      href={isHost ? '/board' : '/join'}
      onClick={() => { if (isHost) sessionStorage.removeItem('monopoly_host_room_id'); }}
      className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-8 rounded-lg transition-colors"
    >
      {isHost ? 'もう一度プレイ' : 'ルーム選択に戻る'}
    </a>
  </div>
);

// ===== "/board" - The Host Strategy =====
const BoardScreen = () => {
  const { isGameStarted, isGameOver, endGame } = useGame();

  if (isGameOver) {
    return <GameOverScreen isHost={true} />;
  }

  if (!isGameStarted) {
    return <SetupScreen />;
  }

  return (
    <div className="flex h-screen bg-gray-900 text-white overflow-hidden">
      <div className="flex-1 flex justify-center items-center p-4">
        <Board />
      </div>
      <div className="w-96 bg-gray-800 p-4 border-l border-gray-700 flex flex-col gap-4">
        <PlayerInfo />
        <TradeModal currentPlayerId={0} />
        {/* End Game Button */}
        <div className="mt-auto pt-4 border-t border-gray-700">
          <button
            onClick={() => {
              if (window.confirm('ゲームを終了しますか？全員の画面に終了が通知されます。')) {
                endGame();
              }
            }}
            className="w-full py-2 bg-red-800 hover:bg-red-700 text-white font-bold rounded-lg border border-red-600 transition-colors"
          >
            🚩 ゲームを終了する
          </button>
        </div>
      </div>
    </div>
  );
};

// ===== "/player/:id" - The Player Strategy =====
const PlayerScreenWrapper = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const roomIdParam = searchParams.get('roomId');

  if (!roomIdParam) {
    return <Navigate to="/join" replace />;
  }

  return (
    <GameProvider isHost={false}>
      <PlayerScreen id={id} roomIdParam={roomIdParam} />
    </GameProvider>
  );
};

const PlayerScreen = ({ id, roomIdParam }: { id?: string, roomIdParam: string }) => {
  const { isGameStarted, joinRoom, roomId, roomError, isConnected, isGameOver } = useGame();

  // Attempt to join the room on mount or when connection becomes available
  useEffect(() => {
    if (isConnected && !roomId && roomIdParam) {
      joinRoom(roomIdParam);
    }
  }, [isConnected, roomId, roomIdParam, joinRoom]);

  if (isGameOver) {
    return <GameOverScreen isHost={false} />;
  }

  if (roomError) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gray-900 text-white p-4">
        <div className="bg-red-900 border border-red-500 text-red-100 p-6 rounded-lg text-center shadow-lg">
          <h2 className="text-2xl font-bold mb-4">エラーが発生しました</h2>
          <p className="mb-6">{roomError}</p>
          <a href="/join" className="bg-white text-red-900 font-bold py-2 px-6 rounded hover:bg-gray-200 transition-colors">
            戻る
          </a>
        </div>
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gray-900 text-white p-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mb-4"></div>
        <div className="text-xl">サーバーに接続しています...</div>
        <div className="text-gray-400 text-sm mt-4 text-center max-w-sm">
          Wi-Fiが同じネットワークに接続されているか確認してください。
        </div>
      </div>
    );
  }

  if (!roomId) {
    return <div className="flex items-center justify-center h-screen bg-gray-900 text-white text-2xl animate-pulse">入室情報を確認中...</div>;
  }

  if (!isGameStarted) {
    // Players just wait until host starts
    return <div className="flex flex-col items-center justify-center h-screen bg-gray-900 text-white p-4 text-center">
      <div className="animate-bounce text-4xl mb-4">🎮</div>
      <div className="text-2xl font-bold mb-2">準備完了！</div>
      <div className="text-gray-400">ホストがゲームを開始するのを待っています...</div>
    </div>;
  }

  return (
    <div className="flex flex-col md:flex-row h-screen bg-gray-900 text-white overflow-auto md:overflow-hidden">
      {/* Player screen gets the board as requested by user */}
      <div className="flex-1 flex justify-center items-center p-2 min-h-[60vh] md:min-h-0">
        <div className="transform scale-[0.6] sm:scale-75 md:scale-100 origin-center">
          <Board />
        </div>
      </div>
      <div className="w-full md:w-96 shrink-0 bg-gray-800 p-4 border-t md:border-t-0 md:border-l border-gray-700 flex flex-col gap-4 overflow-y-auto">
        <PlayerInfo playerId={Number(id)} />
        <ActionPanel playerId={Number(id)} />
        <TradeModal currentPlayerId={Number(id)} />
      </div>
    </div>
  );
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/board" element={
          <GameProvider isHost={true}>
            <CardModal />
            <BoardScreen />
          </GameProvider>
        } />

        <Route path="/player/:id" element={<PlayerScreenWrapper />} />

        <Route path="/join" element={<JoinScreen />} />

        <Route path="*" element={<Navigate to="/board" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
