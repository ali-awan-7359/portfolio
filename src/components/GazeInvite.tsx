/**
 * Runs the real Gaze on this page. The script is under 1 KB, and the camera and vision model
 * only load after someone agrees. Private results are at the link saved when the site was added.
 */
export default function GazeInvite() {
  return (
    <section className="gaze-invite wrap" data-gaze-ignore="">
      <script async type="module" src="https://gaze-roan-pi.vercel.app/sdk/gaze.js" data-site="1accd6753fe5" />
      <div>
        <h2>This page uses it too</h2>
        <p>
          Turn on your webcam, follow the dots and read on. I&rsquo;ll see which parts you read and which you skipped,
          never the video.
        </p>
      </div>
      <button type="button" className="button" data-gaze-start="">Let Gaze watch me read</button>
    </section>
  );
}
