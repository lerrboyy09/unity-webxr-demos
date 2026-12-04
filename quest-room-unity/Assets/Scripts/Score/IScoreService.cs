namespace QuestRoom.Score
{
    /// <summary>
    /// Kontrak layanan skor. Logika game bergantung pada interface ini,
    /// bukan pada implementasi konkret (Dependency Inversion Principle).
    /// </summary>
    public interface IScoreService
    {
        int CurrentScore { get; }
        int TargetScore { get; }

        void AddScore(int amount);
        void ResetScore();

        event System.Action<int> ScoreChanged;
    }
}
