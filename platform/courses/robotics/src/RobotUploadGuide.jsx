import { forwardRef } from 'react';
import { Cable, Copy, Download, ExternalLink } from 'lucide-react';

export default forwardRef(function RobotUploadGuide({ hasCode, onCopy, onDownload }, ref) {
  return <section ref={ref} tabIndex={-1} className="robot-upload-guide" aria-label="Robot upload guide">
    <div className="robot-upload-heading"><Cable size={24} aria-hidden="true" /><h2>Upload through Walnut</h2><span className="robot-upload-status">Not uploaded</span></div>
    <p>Your draft stays in the editor. This website cannot upload directly to your robot yet. Finish connecting and running in Walnut Robotics with your teacher.</p>
    <ol className="robot-upload-steps">
      <li><b>Choose your robot in Walnut</b><p>Open Walnut Robotics on a Windows PC or Mac. Pick the workspace for the exact robot you have, then connect using Walnut's controls.</p></li>
      <li><b>Take your code with you</b><p>Copy this draft and paste it into Walnut's Python editor. You can also download a Python file to keep or move to the computer with Walnut.</p></li>
      <li><b>Check it together, then run</b><p>Our web simulator uses Buggy Ultra commands. A standard AlphaPi Buggy can use different commands. Ask your teacher to check the code for your model, then use Walnut to upload or run it.</p></li>
    </ol>
    <div className="robot-upload-actions"><button disabled={!hasCode} onClick={onCopy}><Copy size={17} aria-hidden="true" />Copy for Walnut</button><button disabled={!hasCode} onClick={onDownload}><Download size={17} aria-hidden="true" />Download for Walnut</button></div>
    <p className="robot-upload-mobile">On a phone or iPad? You can keep learning in the Web simulator. For this upload route, move your downloaded file to the PC or Mac with Walnut.</p>
    <a href="https://www.walnutedutech.com/download-robotics-app" target="_blank" rel="noreferrer">Get Walnut Robotics <ExternalLink size={15} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>
    <p className="robot-upload-note">Copying or downloading keeps a copy of your code. It does not connect a robot, upload a program, or confirm that your program works on real hardware.</p>
  </section>;
});
