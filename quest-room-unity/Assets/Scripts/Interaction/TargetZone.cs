using UnityEngine;
using UnityEngine.Events;

namespace QuestRoom.Interaction
{
    /// <summary>
    /// Zona target (trigger volume). Memberi skor hanya jika objek dengan
    /// ID yang benar diam di dalam zona selama <see cref="settleSeconds"/>
    /// dan tidak sedang dipegang — mencegah false positive saat objek
    /// cuma lewat atau dilempar melewati zona.
    /// Anti double-score untuk satu entry ditangani GameManager.
    /// </summary>
    [RequireComponent(typeof(Collider))]
    public sealed class TargetZone : MonoBehaviour
    {
        [Tooltip("Hanya objek dengan ID ini yang bisa mencetak skor.")]
        [SerializeField] private string requiredObjectId = "red-cube";

        [Tooltip("Objek harus diam di zona selama ini sebelum skor dihitung.")]
        [SerializeField, Min(0f)] private float settleSeconds = 0.25f;

        [SerializeField] private UnityEvent<GrabbableObject> onTargetReached =
            new UnityEvent<GrabbableObject>();

        public UnityEvent<GrabbableObject> OnTargetReached => onTargetReached;

        private GrabbableObject _current;
        private float _insideSince;

        private void Awake()
        {
            // Zona deteksi, bukan penghalang fisik.
            GetComponent<Collider>().isTrigger = true;
        }

        private void OnTriggerEnter(Collider other)
        {
            if (!other.TryGetComponent(out GrabbableObject grabbable)) return;
            if (grabbable.ObjectId != requiredObjectId) return;

            _current = grabbable;
            _insideSince = Time.time;
        }

        private void OnTriggerExit(Collider other)
        {
            if (_current != null && other.gameObject == _current.gameObject)
                _current = null;
        }

        // Satu-satunya Update() di project ini, dan memang diperlukan:
        // timer settle tidak bisa diwakili event trigger saja.
        private void Update()
        {
            if (_current == null) return;
            if (_current.isSelected) return; // masih dipegang -> belum dihitung
            if (Time.time - _insideSince < settleSeconds) return;

            onTargetReached.Invoke(_current);
            _current = null;
        }
    }
}
