using System.Collections.Generic;
using UnityEngine;
using QuestRoom.Interaction;
using QuestRoom.Score;
using QuestRoom.Utils;

namespace QuestRoom.Game
{
    /// <summary>
    /// Orkestrator game "Quest Room". Satu-satunya kelas yang tahu
    /// hubungan antar sistem (skor, zona target, spawn, reset).
    /// Tidak ada logika frame-per-frame di sini (tanpa Update):
    /// semua reaksi berjalan lewat event.
    /// </summary>
    public sealed class QuestRoomGameManager : MonoBehaviour
    {
        [Header("Services")]
        [SerializeField] private ScoreManager scoreManager;
        [SerializeField] private TargetZone targetZone;

        [Header("Room Content")]
        [SerializeField] private List<GrabbableObject> grabbables = new List<GrabbableObject>();
        [SerializeField] private GrabbableObject extraCubePrefab;
        [SerializeField] private Transform spawnPoint;
        [SerializeField, Min(0)] private int maxExtraCubes = 3;

        private ObjectPool<GrabbableObject> _extraCubePool;
        private readonly HashSet<string> _scoredObjectIds = new HashSet<string>();
        private int _spawnedExtraCubes;

        private void Awake()
        {
            if (scoreManager == null)
                Debug.LogError("[QuestRoomGameManager] ScoreManager belum di-assign.", this);
            if (targetZone == null)
                Debug.LogError("[QuestRoomGameManager] TargetZone belum di-assign.", this);

            if (extraCubePrefab != null)
                _extraCubePool = new ObjectPool<GrabbableObject>(extraCubePrefab, transform, prewarm: 1);
        }

        private void OnEnable()
        {
            if (targetZone != null)
                targetZone.OnTargetReached.AddListener(OnTargetReached);
        }

        private void OnDisable()
        {
            if (targetZone != null)
                targetZone.OnTargetReached.RemoveListener(OnTargetReached);
        }

        /// <summary>
        /// Satu objek hanya bisa mencetak skor sekali per ronde — mencegah
        /// farm skor dengan memasukkan-mengeluarkan objek yang sama.
        /// </summary>
        private void OnTargetReached(GrabbableObject obj)
        {
            if (obj == null) return;
            if (!_scoredObjectIds.Add(obj.ObjectId)) return;
            scoreManager?.AddScore(1);
        }

        /// <summary>Spawn kubus tambahan dari pool (dipanggil tombol "+ CUBE").</summary>
        public void SpawnExtraCube()
        {
            if (_extraCubePool == null) return;
            if (_spawnedExtraCubes >= maxExtraCubes) return;

            GrabbableObject cube = _extraCubePool.Get(spawnPoint.position, Quaternion.identity);
            _spawnedExtraCubes++;
            if (!grabbables.Contains(cube))
                grabbables.Add(cube);
        }

        /// <summary>Acak warna semua objek grabbable (dipanggil tombol "COLOR").</summary>
        public void RandomizeColors()
        {
            foreach (GrabbableObject g in grabbables)
            {
                if (g == null) continue;
                Renderer rend = g.GetComponent<Renderer>();
                // NOTE: .material membuat instance material per objek — OK
                // untuk demo kecil; untuk project besar pakai MaterialPropertyBlock.
                if (rend != null)
                    rend.material.color = Random.ColorHSV(0f, 1f, 0.6f, 0.9f, 0.5f, 0.7f);
            }
        }

        /// <summary>Kembalikan seluruh ruangan ke kondisi awal.</summary>
        public void ResetRoom()
        {
            _scoredObjectIds.Clear();
            _spawnedExtraCubes = 0;
            scoreManager?.ResetScore();

            foreach (GrabbableObject g in grabbables)
            {
                if (g != null)
                    g.ResetToHome();
            }
        }
    }
}
