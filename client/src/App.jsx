import { useState, useEffect, useCallback } from "react";
import { io } from "socket.io-client";
import Arena from "./Arena";
import AuthScreen from "./components/AuthScreen";
import Lobby from "./components/Lobby";
import ProfileDrawer from "./components/ProfileDrawer";
import {
  API,
  fetchMe,
  fetchLeaderboard,
  fetchPotd,
  createGuestSession,
  updateUsername,
  fighterId,
} from "./utils/api";

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(() =>
    Boolean(localStorage.getItem("token"))
  );
  const [checkingMatch, setCheckingMatch] = useState(
    () => localStorage.getItem("bitfight_in_match") === "1"
  );

  const [socket, setSocket] = useState(null);
  const [socketStatus, setSocketStatus] = useState("Disconnected");
  const [leaderboard, setLeaderboard] = useState([]);
  const [potd, setPotd] = useState(null);
  const [potdSolved, setPotdSolved] = useState(false);

  const [profileOpen, setProfileOpen] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [inQueue, setInQueue] = useState(false);
  const [queueMessage, setQueueMessage] = useState("");
  const [match, setMatch] = useState(null);

  const userId = fighterId(user);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setUser(await fetchMe(token));
    } catch {
      localStorage.removeItem("token");
      setUser(null);
    }
  }, []);

  const refreshLeaderboard = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setLeaderboard(await fetchLeaderboard(token));
    } catch {
      // Keep last known leaderboard on transient error.
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function ensureSession() {
      const token = localStorage.getItem("token");
      if (token) {
        try {
          const restoredUser = await fetchMe(token);
          if (active) setUser(restoredUser);
          return;
        } catch {
          localStorage.removeItem("token");
        }
      }

      try {
        const guest = await createGuestSession();
        localStorage.setItem("token", guest.token);
        if (active) setUser(guest.user);
      } catch {
        // Offline / backend starting up; Lobby still renders
      }
    }

    ensureSession().finally(() => {
      if (active) setCheckingAuth(false);
    });

    return () => {
      active = false;
    };
  }, []);

  // 2. Connect socket & listen for server events (keyed strictly on userId)
  useEffect(() => {
    if (!userId) return;

    const wasInMatch = localStorage.getItem("bitfight_in_match") === "1";
    setCheckingMatch(wasInMatch);

    const token = localStorage.getItem("token");
    const newSocket = io(API, {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    fetchLeaderboard(token)
      .then((board) => setLeaderboard(board))
      .catch(() => {});

    fetchPotd()
      .then((data) => {
        setPotd(data);
        const pid = data?.problem?._id;
        if (pid) {
          try {
            setPotdSolved(localStorage.getItem(`bitfight_potd_solved_${pid}`) === "1");
          } catch {
            setPotdSolved(false);
          }
        }
      })
      .catch(() => {});

    function handleConnect() {
      setSocket(newSocket);
      setSocketStatus("Connected: " + newSocket.id);
    }

    function handleDisconnect() {
      setSocketStatus("Disconnected");
    }

    function handleConnectError(err) {
      setSocketStatus("Error: " + err.message);
      localStorage.removeItem("bitfight_in_match");
      setCheckingMatch(false);
    }

    function handleNoActiveMatch() {
      localStorage.removeItem("bitfight_in_match");
      setCheckingMatch(false);
    }

    function handleQueueWaiting(data) {
      setInQueue(true);
      setQueueMessage(data?.message || "Looking for an opponent...");
    }

    function handleQueueLeft() {
      setInQueue(false);
      setQueueMessage("");
    }

    function handleQueueError(data) {
      setInQueue(false);
      setQueueMessage("Error: " + (data?.message || "Queue error"));
    }

    function handleQueueTimeout() {
      setInQueue(false);
      setQueueMessage("");
    }

    function handleMatchStart(data) {
      localStorage.setItem("bitfight_in_match", "1");
      setInQueue(false);
      setQueueMessage("");
      setMatch(data);
      setCheckingMatch(false);
    }

    newSocket.on("connect", handleConnect);
    newSocket.on("disconnect", handleDisconnect);
    newSocket.on("connect_error", handleConnectError);
    newSocket.on("no_active_match", handleNoActiveMatch);
    newSocket.on("queue_waiting", handleQueueWaiting);
    newSocket.on("queue_left", handleQueueLeft);
    newSocket.on("queue_error", handleQueueError);
    newSocket.on("queue_timeout", handleQueueTimeout);
    newSocket.on("match_start", handleMatchStart);

    return () => {
      newSocket.off("connect", handleConnect);
      newSocket.off("disconnect", handleDisconnect);
      newSocket.off("connect_error", handleConnectError);
      newSocket.off("no_active_match", handleNoActiveMatch);
      newSocket.off("queue_waiting", handleQueueWaiting);
      newSocket.off("queue_left", handleQueueLeft);
      newSocket.off("queue_error", handleQueueError);
      newSocket.off("queue_timeout", handleQueueTimeout);
      newSocket.off("match_start", handleMatchStart);
      newSocket.disconnect();
    };
  }, [userId]);


  function handleAuthSuccess(data) {
    localStorage.setItem("token", data.token);
    setUser(data.user);
    setShowAuth(false);
    refreshLeaderboard();
  }

  async function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("bitfight_in_match");
    setSocket(null);
    setSocketStatus("Disconnected");
    setInQueue(false);
    setQueueMessage("");
    setMatch(null);
    setProfileOpen(false);
    try {
      const guest = await createGuestSession();
      localStorage.setItem("token", guest.token);
      setUser(guest.user);
    } catch {
      setUser(null);
    }
  }

  function handleFindMatch(selectedMode, problemType = "dsa") {
    if (!socket) return;
    setQueueMessage("");
    socket.emit("join_queue", { mode: selectedMode, problemtype: problemType });
  }

  function handleLeaveQueue(selectedMode, problemType = "dsa") {
    if (!socket) return;
    socket.emit("leave_queue", { mode: selectedMode, problemtype: problemType });
  }

  async function handleUpdateUsername(newUsername) {
    const token = localStorage.getItem("token");
    if (!token) {
      throw new Error("Session not ready yet");
    }
    const updatedUser = await updateUsername(token, newUsername);
    setUser(updatedUser);
    refreshLeaderboard();
  }

  function handleBackToLobby() {
    localStorage.removeItem("bitfight_in_match");
    setMatch(null);
    refreshUser();
    refreshLeaderboard();
  }

  function handleSolvePotd() {
    if (!potd?.problem) return;
    setMatch({
      matchId: `potd-${potd.problem._id}`,
      problem: potd.problem,
      isPotd: true,
      problemId: potd.problem._id,
    });
  }

  function handlePotdSolved(problemId) {
    setPotdSolved(true);
    try {
      if (problemId) {
        localStorage.setItem(`bitfight_potd_solved_${problemId}`, "1");
      }
    } catch {
      // Ignore storage errors
    }
  }

  const restoringMatch = localStorage.getItem("bitfight_in_match") === "1";

  if (restoringMatch && (checkingAuth || (user && checkingMatch))) {
    return (
      <div className="auth-loading">
        LOADING FIGHTER DATA<span aria-hidden="true">...</span>
      </div>
    );
  }

  if (checkingAuth) {
    return null;
  }

  if (user && match) {
    return (
      <Arena
        key={match.matchId}
        match={match}
        socket={socket}
        user={user}
        onBackToLobby={handleBackToLobby}
        onPotdSolved={handlePotdSolved}
      />
    );
  }

  if (showAuth) {
    return (
      <AuthScreen
        onAuthSuccess={handleAuthSuccess}
        onCancel={() => setShowAuth(false)}
      />
    );
  }

  let myRank = null;
  for (let i = 0; i < leaderboard.length; i += 1) {
    if (fighterId(leaderboard[i]) === userId) {
      myRank = i + 1;
      break;
    }
  }

  return (
    <>
      <Lobby
        user={user || { username: "guest", stats: { elo: 1200, wins: 0, losses: 0 }, isGuest: true }}
        leaderboard={leaderboard}
        potd={potd}
        potdSolved={potdSolved}
        socketStatus={socketStatus}
        socketReady={Boolean(socket)}
        inQueue={inQueue}
        queueMessage={queueMessage}
        onFindMatch={handleFindMatch}
        onLeaveQueue={handleLeaveQueue}
        onSolvePotd={handleSolvePotd}
        onOpenProfile={() => setProfileOpen(true)}
        onOpenAuth={() => setShowAuth(true)}
        onLogout={handleLogout}
      />

      <ProfileDrawer
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        user={user || { username: "guest", stats: { elo: 1200, wins: 0, losses: 0 }, isGuest: true }}
        socketStatus={socketStatus}
        myRank={myRank}
        onUpdateUsername={handleUpdateUsername}
      />
    </>
  );
}
