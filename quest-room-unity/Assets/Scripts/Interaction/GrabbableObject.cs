using UnityEngine;
using UnityEngine.Events;
using UnityEngine.XR.Interaction.Toolkit;

namespace QuestRoom.Interaction
{
    /// <summary>
    /// Objek yang bisa di-grab di VR (turunan XRGrabInteractable).
    /// Menyimpan pose awal untuk reset, dan memberi event grab/release
    /// supaya sistem lain (audio, skor, UI) bisa bereaksi tanpa
    /// bergantung langsung pada script ini.
    /// </summary>
    [RequireComponent(typeof(Rigidbody))]
    [RequireComponent(typeof(Collider))]
    public sealed class GrabbableObject : XRGrabInteractable
    {
        [Tooltip("ID unik, dipakai TargetZone untuk mengenali objek yang benar.")]
        [SerializeField] private string objectId = "grabbable";

        [SerializeField] private UnityEvent onGrabbed = new UnityEvent();
        [SerializeField] private UnityEvent onReleased = new UnityEvent();

        public string ObjectId => objectId;
        public UnityEvent OnGrabbed => onGrabbed;
        public UnityEvent OnReleased => onReleased;

        private Vector3 _homePosition;
        private Quaternion _homeRotation;
        private Rigidbody _rigidbody;

        protected override void Awake()
        {
            base.Awake();
            _homePosition = transform.position;
            _homeRotation = transform.rotation;
            _rigidbody = GetComponent<Rigidbody>();

            // VelocityTracking: lemparan terasa natural karena XRI mengikuti
            // kecepatan tangan; tanpa Update() tambahan.
            movementType = MovementType.VelocityTracking;
            throwOnDetach = true;
        }

        protected override void OnSelectEntered(SelectEnterEventArgs args)
        {
            base.OnSelectEntered(args);
            onGrabbed.Invoke();
        }

        protected override void OnSelectExited(SelectExitEventArgs args)
        {
            base.OnSelectExited(args);
            onReleased.Invoke();
        }

        /// <summary>
        /// Kembalikan objek ke pose awal. Aman dipanggil saat objek sedang
        /// dipegang: lepas dulu dari interactor lewat Interaction Manager.
        /// </summary>
        public void ResetToHome()
        {
            if (isSelected && interactionManager != null && interactorsSelecting.Count > 0)
                interactionManager.SelectExit(interactorsSelecting[0], this);

            transform.SetPositionAndRotation(_homePosition, _homeRotation);

            if (_rigidbody != null)
            {
                _rigidbody.velocity = Vector3.zero;
                _rigidbody.angularVelocity = Vector3.zero;
            }
        }
    }
}
