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

// "/board" - The Host Strategy
const BoardScreen = () => {
  const { isGameStarted } = useGame();

  if (!isGameStarted) {
    return <SetupScreen />;
  }

  return (
    <div className="flex h-screen bg-gray-900 text-white overflow-hidden">
      <div className="flex-1 flex justify-center items-center p-4">
        <Board />
      </div>
      <div className="w-96 bg-gray-800 p-4 border-l border-gray-700 flex flex-col gap-4">
        {/* On the big screen, we might show all players' info or general status, but for now we'll keep PlayerInfo (maybe tweaked later) */}
        <PlayerInfo />
        <TradeModal currentPlayerId={0} />
      </div>
    </div>
  );
};

// "/player/:id" - The Player Strategy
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
  const { isGameStarted, joinRoom, roomId, roomError, isConnected } = useGame();

  // Attempt to join the room on mount or when connection becomes available
  useEffect(() => {
    if (isConnected && !roomId && roomIdParam) {
      joinRoom(roomIdParam);
    }
  }, [isConnected, roomId, roomIdParam, joinRoom]);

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
